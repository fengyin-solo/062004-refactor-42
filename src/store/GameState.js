/**
 * 游戏状态管理器 - 集中管理游戏状态和模块交互
 */
import GeneSystem from '../modules/GeneSystem'
import GrowthSystem from '../modules/GrowthSystem'
import ResourceSystem from '../modules/ResourceSystem'
import SeasonSystem from '../modules/SeasonSystem'
import PollinationSystem from '../modules/PollinationSystem'
import EcosystemSystem from '../modules/EcosystemSystem'
import AchievementSystem from '../modules/AchievementSystem'
import SaveSystem from '../modules/SaveSystem'

export class GameStateManager {
  constructor() {
    // 初始化所有系统模块
    this.geneSystem = new GeneSystem()
    this.growthSystem = new GrowthSystem()
    this.resourceSystem = new ResourceSystem()
    this.seasonSystem = new SeasonSystem()
    this.pollinationSystem = new PollinationSystem(this.geneSystem)
    this.ecosystemSystem = new EcosystemSystem()
    this.achievementSystem = new AchievementSystem()
    this.saveSystem = new SaveSystem()
    
    // 游戏状态
    this.gameState = {
      version: '1.0.0',
      dayCount: 1,
      season: 'spring',
      dayInSeason: 0,
      resources: {},
      garden: [],
      seedInventory: {},
      achievements: {},
      unlockedFeatures: new Set(),
      statistics: {},
      ecologicalBalance: 1.0,
      beneficialInsects: new Map(),
      pedigree: [],
      sessionStart: Date.now(),
      playTime: 0
    }
    
    // 事件回调
    this.eventCallbacks = new Map()
    
    // 初始化
    this.initialize()
  }

  /**
   * 初始化游戏状态
   */
  initialize() {
    // 初始化存档系统
    this.saveSystem.initialize()
    
    // 加载默认状态或最后存档
    const lastSave = this.loadLastSave()
    if (lastSave.success) {
      this.loadGameState(lastSave.gameState)
    } else {
      this.initializeNewGame()
    }
    
    // 注册事件监听器
    this.registerEventListeners()
  }

  /**
   * 初始化新游戏
   */
  initializeNewGame() {
    // 初始化资源
    this.gameState.resources = this.resourceSystem.initializeResources()
    
    // 初始化花园
    this.gameState.garden = Array(36).fill(null).map(() => ({
      plant: null,
      watered: false,
      fertilized: false,
      hasWeeds: false
    }))
    
    // 初始化种子库存
    this.gameState.seedInventory = {
      1: 5, // 红色花
      2: 5, // 黄色花
      3: 5  // 蓝色花
    }
    
    // 初始化成就
    this.gameState.achievements = this.achievementSystem.initializeAchievements()
    
    // 初始化统计数据
    this.gameState.statistics = this.achievementSystem.initializeAchievements().statistics
    
    // 初始化季节
    const seasonState = this.seasonSystem.initializeSeason()
    this.gameState.season = seasonState.currentSeason
    this.gameState.dayCount = seasonState.dayCount
    this.gameState.dayInSeason = seasonState.dayInSeason
    
    // 初始化生态系统
    const ecosystemState = this.ecosystemSystem.initializeEcosystem()
    this.gameState.ecologicalBalance = ecosystemState.ecologicalBalance
    this.gameState.beneficialInsects = ecosystemState.beneficialInsects
    
    // 初始化解锁功能
    this.gameState.unlockedFeatures = new Set(['basic_pollination', 'simple_growth'])
    
    // 创建初始存档
    this.saveSystem.createNewSave(0, this.gameState)
    
    this.emitEvent('game_started', { initialState: this.gameState })
  }

  /**
   * 加载游戏状态
   * @param {Object} savedState - 保存的游戏状态
   */
  loadGameState(savedState) {
    this.gameState = { ...this.gameState, ...savedState }
    
    // 恢复特殊类型
    if (Array.isArray(this.gameState.unlockedFeatures)) {
      this.gameState.unlockedFeatures = new Set(this.gameState.unlockedFeatures)
    }
    
    if (typeof this.gameState.beneficialInsects === 'object' && !Array.isArray(this.gameState.beneficialInsects)) {
      this.gameState.beneficialInsects = new Map(Object.entries(this.gameState.beneficialInsects))
    }
    
    this.emitEvent('game_loaded', { state: this.gameState })
  }

  /**
   * 处理游戏日循环
   * @returns {Object} 每日更新结果
   */
  processDay() {
    const result = {
      seasonChanged: false,
      events: [],
      achievements: [],
      resources: {},
      gardenChanges: []
    }
    
    // 记录开始时间
    const dayStart = Date.now()
    
    // 季节变化
    const seasonChange = this.seasonSystem.processSeasonChange(this.gameState)
    if (seasonChange) {
      result.seasonChanged = true
      result.events.push(seasonChange)
      this.emitEvent('season_changed', seasonChange)
    }
    
    // 资源再生
    this.resourceSystem.processDailyRegeneration(
      this.gameState.resources,
      this.gameState.season,
      this.gameState
    )
    
    // 植物生长
    const growthResults = this.processPlantGrowth()
    result.gardenChanges.push(...growthResults)
    
    // 生态系统更新
    const ecosystemResults = this.ecosystemSystem.dailyUpdate(this.gameState)
    if (ecosystemResults.newOutbreaks.length > 0) {
      result.events.push(...ecosystemResults.newOutbreaks)
    }
    
    // 成就更新
    const achievementResults = this.achievementSystem.updateAchievements(this.gameState)
    if (achievementResults.newlyUnlocked.length > 0) {
      result.achievements.push(...achievementResults.newlyUnlocked)
      this.emitEvent('achievements_unlocked', achievementResults.newlyUnlocked)
    }
    
    // 更新统计数据
    this.updateStatistics()
    
    // 自动保存
    this.autoSave()
    
    // 记录游戏时间
    this.gameState.playTime += Date.now() - dayStart
    
    this.emitEvent('day_ended', result)
    
    return result
  }

  /**
   * 处理植物生长
   * @returns {Object[]} 生长结果
   */
  processPlantGrowth() {
    const results = []
    
    this.gameState.garden.forEach((plot, index) => {
      if (plot.plant && plot.plant.stage < 6) { // 6 = 枯萎
        const growthResult = this.growthSystem.processDailyGrowth(
          plot.plant,
          this.gameState.season,
          this.gameState.resources
        )
        
        if (growthResult.stageChanged) {
          results.push({
            type: 'stage_change',
            plotIndex: index,
            plant: plot.plant,
            oldStage: growthResult.oldStage,
            newStage: growthResult.newStage,
            producedSeeds: growthResult.producedSeeds
          })
          
          // 添加种子到库存
          if (growthResult.producedSeeds > 0) {
            this.addSeeds(plot.plant.typeId, growthResult.producedSeeds)
          }
          
          // 记录成就事件
          this.achievementSystem.recordEvent(this.gameState, 'plant_grown')
        }
      }
    })
    
    return results
  }

  /**
   * 种植种子
   * @param {number} plotIndex - 地块索引
   * @param {number} seedTypeId - 种子类型ID
   * @returns {Object} 种植结果
   */
  plantSeed(plotIndex, seedTypeId) {
    if (plotIndex < 0 || plotIndex >= this.gameState.garden.length) {
      return { success: false, error: '无效的地块索引' }
    }
    
    const plot = this.gameState.garden[plotIndex]
    if (plot.plant) {
      return { success: false, error: '地块已被占用' }
    }
    
    if (!this.gameState.seedInventory[seedTypeId] || this.gameState.seedInventory[seedTypeId] <= 0) {
      return { success: false, error: '种子不足' }
    }
    
    // 获取种子配置
    const seedConfig = this.getSeedConfig(seedTypeId)
    if (!seedConfig) {
      return { success: false, error: '未知的种子类型' }
    }
    
    // 创建植物
    const plant = {
      id: `plant_${Date.now()}_${plotIndex}`,
      typeId: seedTypeId,
      name: seedConfig.name,
      color: seedConfig.color,
      gene: seedConfig.gene,
      dominantGenes: this.geneSystem.parseGenotype(seedConfig.gene).dominant,
      recessiveGenes: this.geneSystem.parseGenotype(seedConfig.gene).recessive,
      stage: 1, // 发芽阶段
      stageIcon: '🌱',
      stageText: '发芽',
      growthProgress: 0,
      watered: false,
      fertilized: false,
      hasPest: false,
      hasDisease: false,
      createdAt: Date.now(),
      matureAt: Date.now() + 86400000 * 3, // 3天后成熟
      parent1: null,
      parent2: null,
      generation: 0
    }
    
    // 初始化生长状态
    this.growthSystem.initializeGrowth(plant, this.gameState.season)
    
    // 种植到地块
    plot.plant = plant
    
    // 消耗种子
    this.gameState.seedInventory[seedTypeId]--
    if (this.gameState.seedInventory[seedTypeId] === 0) {
      delete this.gameState.seedInventory[seedTypeId]
    }
    
    // 记录统计
    this.achievementSystem.recordEvent(this.gameState, 'plant_grown')
    
    this.emitEvent('plant_planted', { plotIndex, plant })
    
    return { success: true, plant, plotIndex }
  }

  /**
   * 给植物浇水
   * @param {number} plotIndex - 地块索引
   * @returns {Object} 浇水结果
   */
  waterPlant(plotIndex) {
    if (plotIndex < 0 || plotIndex >= this.gameState.garden.length) {
      return { success: false, error: '无效的地块索引' }
    }
    
    const plot = this.gameState.garden[plotIndex]
    if (!plot.plant || plot.plant.stage === 6) { // 6 = 枯萎
      return { success: false, error: '地块中没有可浇水的植物' }
    }
    
    // 检查是否有足够资源
    if (this.gameState.resources.water <= 0) {
      return { success: false, error: '水资源不足' }
    }
    
    // 消耗资源
    this.resourceSystem.consumeResources(this.gameState.resources, 'WATERING')
    
    // 标记植物已浇水
    this.growthSystem.waterPlant(plot.plant)
    plot.watered = true
    
    this.emitEvent('plant_watered', { plotIndex, plant: plot.plant })
    
    return { success: true, plotIndex, plant: plot.plant }
  }

  /**
   * 给植物施肥
   * @param {number} plotIndex - 地块索引
   * @returns {Object} 施肥结果
   */
  fertilizePlant(plotIndex) {
    if (plotIndex < 0 || plotIndex >= this.gameState.garden.length) {
      return { success: false, error: '无效的地块索引' }
    }
    
    const plot = this.gameState.garden[plotIndex]
    if (!plot.plant || plot.plant.stage === 6) { // 6 = 枯萎
      return { success: false, error: '地块中没有可施肥的植物' }
    }
    
    // 检查是否有足够资源
    if (this.gameState.resources.fertilizer <= 0) {
      return { success: false, error: '肥料不足' }
    }
    
    // 消耗资源
    this.resourceSystem.consumeResources(this.gameState.resources, 'FERTILIZING')
    
    // 标记植物已施肥
    this.growthSystem.fertilizePlant(plot.plant)
    plot.fertilized = true
    
    this.emitEvent('plant_fertilized', { plotIndex, plant: plot.plant })
    
    return { success: true, plotIndex, plant: plot.plant }
  }

  /**
   * 执行授粉
   * @param {number} plotIndex1 - 第一株植物地块索引
   * @param {number} plotIndex2 - 第二株植物地块索引
   * @returns {Object} 授粉结果
   */
  pollinatePlants(plotIndex1, plotIndex2) {
    if (plotIndex1 < 0 || plotIndex1 >= this.gameState.garden.length ||
        plotIndex2 < 0 || plotIndex2 >= this.gameState.garden.length) {
      return { success: false, error: '无效的地块索引' }
    }
    
    const plot1 = this.gameState.garden[plotIndex1]
    const plot2 = this.gameState.garden[plotIndex2]
    
    if (!plot1.plant || !plot2.plant) {
      return { success: false, error: '地块中没有植物' }
    }
    
    // 检查是否可以授粉
    const canPollinate = this.pollinationSystem.canPollinate(
      plot1.plant,
      plot2.plant,
      this.gameState.season
    )
    
    if (!canPollinate.canPollinate) {
      return { success: false, error: canPollinate.reason }
    }
    
    // 执行授粉
    const pollinationResult = this.pollinationSystem.pollinate(
      plot1.plant,
      plot2.plant,
      this.gameState.season
    )
    
    if (pollinationResult.success) {
      // 添加新种子到库存
      if (pollinationResult.seed) {
        this.addSeeds(pollinationResult.seed.typeId, 1)
      }
      
      // 记录统计
      this.achievementSystem.recordEvent(this.gameState, 'pollination')
      
      this.emitEvent('plants_pollinated', {
        parent1: plot1.plant,
        parent2: plot2.plant,
        seed: pollinationResult.seed,
        result: pollinationResult
      })
    }
    
    return pollinationResult
  }

  /**
   * 使用农药
   * @param {string} targetArea - 目标区域
   * @param {number} targetIndex - 目标索引
   * @returns {Object} 使用结果
   */
  usePesticide(targetArea = 'all', targetIndex = 0) {
    const result = this.ecosystemSystem.applyPesticide(
      this.gameState,
      targetArea,
      targetIndex
    )
    
    if (result.success) {
      this.emitEvent('pesticide_used', result)
      
      // 记录统计
      this.achievementSystem.recordEvent(
        this.gameState, 
        'pest_controlled', 
        result.pestsKilled
      )
    }
    
    return result
  }

  /**
   * 部署益虫
   * @param {string} insectType - 益虫类型
   * @param {number} count - 数量
   * @returns {Object} 部署结果
   */
  deployBeneficialInsect(insectType, count) {
    const result = this.ecosystemSystem.deployBeneficialInsect(
      this.gameState,
      insectType,
      count
    )
    
    if (result.success) {
      this.emitEvent('beneficial_insect_deployed', result)
    }
    
    return result
  }

  /**
   * 制作资源
   * @param {string} recipeId - 配方ID
   * @returns {Object} 制作结果
   */
  craftResource(recipeId) {
    const result = this.resourceSystem.craftResource(this.gameState.resources, recipeId)
    
    if (result.success) {
      this.emitEvent('resource_crafted', result)
    }
    
    return result
  }

  /**
   * 添加种子到库存
   * @param {number} typeId - 种子类型ID
   * @param {number} count - 数量
   */
  addSeeds(typeId, count) {
    if (this.gameState.seedInventory[typeId]) {
      this.gameState.seedInventory[typeId] += count
    } else {
      this.gameState.seedInventory[typeId] = count
    }
    
    // 记录统计
    this.achievementSystem.recordEvent(this.gameState, 'seed_collected', count)
  }

  /**
   * 获取种子配置
   * @param {number} typeId - 种子类型ID
   * @returns {Object|null} 种子配置
   */
  getSeedConfig(typeId) {
    const seedConfigs = {
      1: { name: '红色花', color: '#ff4444', gene: 'RR' },
      2: { name: '黄色花', color: '#ffdd44', gene: 'YY' },
      3: { name: '蓝色花', color: '#4488ff', gene: 'BB' },
      4: { name: '橙色花', color: '#ff8844', gene: 'RY' },
      5: { name: '紫色花', color: '#aa44ff', gene: 'RB' },
      6: { name: '绿色花', color: '#44dd44', gene: 'YB' },
      7: { name: '黑色花', color: '#222222', gene: 'KK' },
      8: { name: '白色花', color: '#ffffff', gene: 'WW' },
      9: { name: '彩虹花', color: '#ff8844', gene: '*R' },
      10: { name: '金色花', color: '#ffdd00', gene: 'GG' }
    }
    
    return seedConfigs[typeId] || null
  }

  /**
   * 更新统计数据
   */
  updateStatistics() {
    // 更新种植统计
    const totalPlants = this.gameState.garden.filter(plot => plot.plant).length
    this.gameState.statistics.plantsGrown = Math.max(
      this.gameState.statistics.plantsGrown || 0,
      totalPlants
    )
    
    // 更新世代统计
    const maxGeneration = Math.max(0, ...this.gameState.garden
      .filter(plot => plot.plant)
      .map(plot => plot.plant.generation || 0))
    this.gameState.statistics.generationsAchieved = Math.max(
      this.gameState.statistics.generationsAchieved || 0,
      maxGeneration
    )
    
    // 更新独特花卉统计
    const uniqueGenes = new Set()
    this.gameState.garden.forEach(plot => {
      if (plot.plant) {
        uniqueGenes.add(plot.plant.gene)
      }
    })
    this.gameState.statistics.uniqueFlowers = uniqueGenes
  }

  /**
   * 保存游戏
   * @param {number} slot - 存档槽位
   * @param {string} saveName - 存档名称
   * @returns {Object} 保存结果
   */
  saveGame(slot = 0, saveName = undefined) {
    const result = this.saveSystem.saveGame(slot, this.gameState, {
      saveName,
      createBackup: true
    })
    
    if (result.success) {
      this.emitEvent('game_saved', result)
    }
    
    return result
  }

  /**
   * 加载游戏
   * @param {number} slot - 存档槽位
   * @returns {Object} 加载结果
   */
  loadGame(slot = 0) {
    const result = this.saveSystem.loadSave(slot)
    
    if (result.success) {
      this.loadGameState(result.gameState)
      this.emitEvent('game_loaded', result)
    }
    
    return result
  }

  /**
   * 自动保存
   */
  autoSave() {
    // 自动保存到最后使用的槽位
    const lastSaveSlot = this.getLastSaveSlot()
    this.saveGame(lastSaveSlot || 0)
  }

  /**
   * 获取最后使用的存档槽位
   * @returns {number|null} 存档槽位
   */
  getLastSaveSlot() {
    // 这里应该从存档系统获取最后使用的槽位
    // 简化实现，默认返回0
    return 0
  }

  /**
   * 加载最后存档
   * @returns {Object} 加载结果
   */
  loadLastSave() {
    const lastSlot = this.getLastSaveSlot()
    if (lastSlot !== null) {
      return this.saveSystem.loadSave(lastSlot)
    }
    
    return { success: false, error: '没有找到存档' }
  }

  /**
   * 注册事件监听器
   */
  registerEventListeners() {
    // 季节变化事件
    this.on('season_changed', (data) => {
      console.log('季节变化:', data)
    })
    
    // 成就解锁事件
    this.on('achievements_unlocked', (data) => {
      console.log('成就解锁:', data)
    })
    
    // 游戏保存事件
    this.on('game_saved', (data) => {
      console.log('游戏已保存:', data)
    })
  }

  /**
   * 注册事件回调
   * @param {string} eventName - 事件名称
   * @param {Function} callback - 回调函数
   */
  on(eventName, callback) {
    if (!this.eventCallbacks.has(eventName)) {
      this.eventCallbacks.set(eventName, [])
    }
    this.eventCallbacks.get(eventName).push(callback)
  }

  /**
   * 移除事件回调
   * @param {string} eventName - 事件名称
   * @param {Function} callback - 回调函数
   */
  off(eventName, callback) {
    if (this.eventCallbacks.has(eventName)) {
      const callbacks = this.eventCallbacks.get(eventName)
      const index = callbacks.indexOf(callback)
      if (index !== -1) {
        callbacks.splice(index, 1)
      }
    }
  }

  /**
   * 触发事件
   * @param {string} eventName - 事件名称
   * @param {Object} data - 事件数据
   */
  emitEvent(eventName, data) {
    if (this.eventCallbacks.has(eventName)) {
      this.eventCallbacks.get(eventName).forEach(callback => {
        callback(data)
      })
    }
  }

  /**
   * 获取游戏状态摘要
   * @returns {Object} 状态摘要
   */
  getGameStateSummary() {
    return {
      dayCount: this.gameState.dayCount,
      season: this.gameState.season,
      resources: { ...this.gameState.resources },
      plantCount: this.gameState.garden.filter(plot => plot.plant).length,
      seedCount: Object.values(this.gameState.seedInventory).reduce((sum, count) => sum + count, 0),
      achievementSummary: this.achievementSystem.getAchievementSummary(this.gameState),
      ecosystemSummary: this.ecosystemSystem.getEcosystemSummary(this.gameState),
      pollinationStats: this.pollinationSystem.getPollinationStats(this.gameState.garden)
    }
  }

  /**
   * 重置游戏
   */
  resetGame() {
    this.initializeNewGame()
    this.emitEvent('game_reset')
  }

  /**
   * 清理资源
   */
  cleanup() {
    this.saveSystem.stopAutoSave()
    this.eventCallbacks.clear()
  }
}

// 创建全局实例
const gameStateManager = new GameStateManager()

export default gameStateManager
