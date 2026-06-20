import { AchievementType, ColorGene } from '../types'

/**
 * 成就与解锁系统模块 - 处理游戏成就、解锁和奖励
 */
export class AchievementSystem {
  constructor() {
    // 成就配置
    this.achievementConfigs = {
      [AchievementType.COLOR_MASTER]: {
        id: AchievementType.COLOR_MASTER,
        name: '色彩大师',
        description: '培育出所有基础颜色的花卉',
        icon: '🎨',
        type: 'collection',
        required: 6,
        progress: 0,
        rewards: {
          resources: { water: 50, fertilizer: 30 },
          unlocks: ['advanced_pollination'],
          seeds: { rainbow: 1 }
        },
        check: (gameState, achievement) => this.checkColorMaster(gameState, achievement)
      },
      [AchievementType.GENE_EXPERT]: {
        id: AchievementType.GENE_EXPERT,
        name: '基因专家',
        description: '成功培育出10代以上的花卉',
        icon: '🧬',
        type: 'generation',
        required: 10,
        progress: 0,
        rewards: {
          resources: { pesticide: 20, compost: 40 },
          unlocks: ['gene_analysis_tool'],
          seeds: { black: 1 }
        },
        check: (gameState, achievement) => this.checkGeneExpert(gameState, achievement)
      },
      [AchievementType.SEASONAL_GARDENER]: {
        id: AchievementType.SEASONAL_GARDENER,
        name: '四季园丁',
        description: '在四个不同季节都成功培育出花卉',
        icon: '🌾',
        type: 'seasonal',
        required: 4,
        progress: 0,
        rewards: {
          resources: { water: 100, fertilizer: 50 },
          unlocks: ['seasonal_bonuses'],
          seeds: { white: 2 }
        },
        check: (gameState, achievement) => this.checkSeasonalGardener(gameState, achievement)
      },
      [AchievementType.PEST_CONTROL]: {
        id: AchievementType.PEST_CONTROL,
        name: '虫害控制专家',
        description: '成功控制10次虫害爆发',
        icon: '🐞',
        type: 'pest_control',
        required: 10,
        progress: 0,
        rewards: {
          resources: { ladybug: 5, pesticide: 30 },
          unlocks: ['natural_pest_control'],
          seeds: { green: 2 }
        },
        check: (gameState, achievement) => this.checkPestControl(gameState, achievement)
      },
      [AchievementType.HYBRID_SPECIALIST]: {
        id: AchievementType.HYBRID_SPECIALIST,
        name: '杂交专家',
        description: '成功进行50次杂交授粉',
        icon: '🔬',
        type: 'hybridization',
        required: 50,
        progress: 0,
        rewards: {
          resources: { fertilizer: 100, water: 100 },
          unlocks: ['advanced_hybridization'],
          seeds: { rainbow: 2 }
        },
        check: (gameState, achievement) => this.checkHybridSpecialist(gameState, achievement)
      },
      'rare_flower_hunter': {
        id: 'rare_flower_hunter',
        name: '稀有花卉猎人',
        description: '培育出5种不同的稀有花卉',
        icon: '💎',
        type: 'rare_collection',
        required: 5,
        progress: 0,
        rewards: {
          resources: { water: 200, fertilizer: 150 },
          unlocks: ['legendary_flowers'],
          seeds: { rainbow: 3 }
        },
        check: (gameState, achievement) => this.checkRareFlowerHunter(gameState, achievement)
      },
      'garden_architect': {
        id: 'garden_architect',
        name: '花园建筑师',
        description: '同时种植36株不同的花卉',
        icon: '🏛️',
        type: 'garden_size',
        required: 36,
        progress: 0,
        rewards: {
          resources: { water: 300, fertilizer: 200 },
          unlocks: ['expanded_garden'],
          seeds: { golden: 1 }
        },
        check: (gameState, achievement) => this.checkGardenArchitect(gameState, achievement)
      },
      'speed_breeder': {
        id: 'speed_breeder',
        name: '快速育种者',
        description: '在30天内培育出彩虹花',
        icon: '⚡',
        type: 'speed_challenge',
        required: 30,
        progress: 0,
        rewards: {
          resources: { water: 150, fertilizer: 100 },
          unlocks: ['accelerated_growth'],
          seeds: { rainbow: 2 }
        },
        check: (gameState, achievement) => this.checkSpeedBreeder(gameState, achievement)
      }
    }

    // 可解锁内容
    this.unlockableContent = {
      'advanced_pollination': {
        name: '高级授粉',
        description: '提高杂交成功率20%',
        type: 'system_bonus',
        effect: { pollination_success: 1.2 }
      },
      'gene_analysis_tool': {
        name: '基因分析工具',
        description: '可以查看详细的基因分析报告',
        type: 'feature',
        component: 'GeneAnalysisPanel'
      },
      'seasonal_bonuses': {
        name: '季节加成',
        description: '每个季节提供独特的生长加成',
        type: 'system_bonus',
        effect: { seasonal_bonuses: true }
      },
      'natural_pest_control': {
        name: '自然虫害控制',
        description: '瓢虫的虫害控制效率提高50%',
        type: 'system_bonus',
        effect: { ladybug_effectiveness: 1.5 }
      },
      'advanced_hybridization': {
        name: '高级杂交',
        description: '解锁特殊基因组合的可能性',
        type: 'system_feature',
        effect: { special_crosses: true }
      },
      'legendary_flowers': {
        name: '传说花卉',
        description: '解锁传说级花卉的培育配方',
        type: 'content_pack',
        seeds: ['legendary_red', 'legendary_blue', 'legendary_yellow']
      },
      'expanded_garden': {
        name: '扩展花园',
        description: '将花园从6x6扩展到8x8',
        type: 'gameplay_change',
        effect: { garden_size: 8 }
      },
      'accelerated_growth': {
        name: '加速生长',
        description: '所有植物生长速度提高30%',
        type: 'system_bonus',
        effect: { growth_speed: 1.3 }
      }
    }

    // 稀有花卉解锁条件
    this.rareFlowerUnlocks = {
      rainbow: {
        requiredAchievements: [AchievementType.COLOR_MASTER],
        requiredGenes: ['R', 'Y', 'B', 'W'],
        requiredGeneration: 5
      },
      black: {
        requiredAchievements: [AchievementType.GENE_EXPERT],
        requiredGenes: ['R', 'Y', 'B'],
        requiredGeneration: 8
      },
      golden: {
        requiredAchievements: ['rare_flower_hunter'],
        requiredGenes: ['*'],
        requiredGeneration: 10
      }
    }

    // 统计数据跟踪
    this.statistics = {
      plantsGrown: 0,
      pollinations: 0,
      pestOutbreaks: 0,
      pestsControlled: 0,
      seedsCollected: 0,
      seasonsSurvived: 0,
      generationsAchieved: 0,
      uniqueFlowers: new Set()
    }
  }

  /**
   * 初始化成就系统
   * @returns {Object} 初始成就状态
   */
  initializeAchievements() {
    const achievements = {}
    
    Object.values(this.achievementConfigs).forEach(config => {
      achievements[config.id] = {
        ...config,
        unlocked: false,
        progress: 0,
        completedAt: null
      }
    })
    
    return {
      achievements,
      unlockedFeatures: new Set(['basic_pollination', 'simple_growth']),
      statistics: { ...this.statistics },
      milestones: []
    }
  }

  /**
   * 检查色彩大师成就
   * @param {Object} gameState - 游戏状态
   * @param {Object} achievement - 成就对象
   * @returns {number} 当前进度
   */
  checkColorMaster(gameState, achievement) {
    const uniqueColors = new Set()
    
    gameState.garden.forEach(plot => {
      if (plot.plant) {
        const genes = plot.plant.gene
        if (genes.includes('R')) uniqueColors.add('red')
        if (genes.includes('Y')) uniqueColors.add('yellow')
        if (genes.includes('B')) uniqueColors.add('blue')
        if (genes.includes('P')) uniqueColors.add('pink')
        if (genes.includes('O')) uniqueColors.add('orange')
        if (genes.includes('V')) uniqueColors.add('purple')
        if (genes.includes('G')) uniqueColors.add('green')
      }
    })
    
    // 统计已收集的种子
    if (gameState.seedInventory) {
      Object.entries(gameState.seedInventory).forEach(([typeId, count]) => {
        if (count > 0) {
          // 根据类型ID判断颜色
          const colorMap = {
            1: 'red',
            2: 'yellow',
            3: 'blue',
            4: 'orange',
            5: 'purple',
            6: 'green'
          }
          const color = colorMap[typeId]
          if (color) uniqueColors.add(color)
        }
      })
    }
    
    return uniqueColors.size
  }

  /**
   * 检查基因专家成就
   * @param {Object} gameState - 游戏状态
   * @param {Object} achievement - 成就对象
   * @returns {number} 当前进度
   */
  checkGeneExpert(gameState, achievement) {
    let maxGeneration = 0
    
    gameState.garden.forEach(plot => {
      if (plot.plant && plot.plant.generation) {
        maxGeneration = Math.max(maxGeneration, plot.plant.generation)
      }
    })
    
    return maxGeneration
  }

  /**
   * 检查四季园丁成就
   * @param {Object} gameState - 游戏状态
   * @param {Object} achievement - 成就对象
   * @returns {number} 当前进度
   */
  checkSeasonalGardener(gameState, achievement) {
    const seasons = new Set()
    
    // 检查经历过的季节
    const seasonsSurvived = Math.floor(gameState.dayCount / 10)
    if (seasonsSurvived >= 4) {
      return 4
    }
    
    // 检查不同季节种植的植物
    gameState.garden.forEach(plot => {
      if (plot.plant && plot.plant.createdSeason) {
        seasons.add(plot.plant.createdSeason)
      }
    })
    
    return seasons.size
  }

  /**
   * 检查虫害控制专家成就
   * @param {Object} gameState - 游戏状态
   * @param {Object} achievement - 成就对象
   * @returns {number} 当前进度
   */
  checkPestControl(gameState, achievement) {
    return gameState.statistics.pestsControlled || 0
  }

  /**
   * 检查杂交专家成就
   * @param {Object} gameState - 游戏状态
   * @param {Object} achievement - 成就对象
   * @returns {number} 当前进度
   */
  checkHybridSpecialist(gameState, achievement) {
    return gameState.statistics.pollinations || 0
  }

  /**
   * 检查稀有花卉猎人成就
   * @param {Object} gameState - 游戏状态
   * @param {Object} achievement - 成就对象
   * @returns {number} 当前进度
   */
  checkRareFlowerHunter(gameState, achievement) {
    let rareCount = 0
    
    gameState.garden.forEach(plot => {
      if (plot.plant) {
        const gene = plot.plant.gene
        if (gene.includes('K') || gene.includes('*')) {
          rareCount++
        }
      }
    })
    
    return Math.min(5, rareCount)
  }

  /**
   * 检查花园建筑师成就
   * @param {Object} gameState - 游戏状态
   * @param {Object} achievement - 成就对象
   * @returns {number} 当前进度
   */
  checkGardenArchitect(gameState, achievement) {
    const plantedPlots = gameState.garden.filter(plot => plot.plant).length
    return plantedPlots
  }

  /**
   * 检查快速育种者成就
   * @param {Object} gameState - 游戏状态
   * @param {Object} achievement - 成就对象
   * @returns {number} 当前进度
   */
  checkSpeedBreeder(gameState, achievement) {
    // 检查是否在30天内培育出彩虹花
    const hasRainbow = gameState.garden.some(plot => 
      plot.plant && plot.plant.gene.includes('*')
    )
    
    if (hasRainbow && gameState.dayCount <= 30) {
      return 30
    }
    
    return Math.min(30, gameState.dayCount)
  }

  /**
   * 获取成就状态摘要
   * @param {Object} gameState - 游戏状态
   * @returns {Object} 成就摘要
   */
  getAchievementSummary(gameState) {
    const achievements = Object.values(gameState.achievements || {})
    const unlockedCount = achievements.filter(a => a.unlocked).length
    const totalCount = achievements.length
    
    return {
      unlockedCount,
      totalCount,
      completionRate: Math.round((unlockedCount / totalCount) * 100),
      recentAchievements: achievements
        .filter(a => a.unlocked)
        .sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0))
        .slice(0, 3),
      nextAchievements: achievements
        .filter(a => !a.unlocked && a.progress > 0)
        .sort((a, b) => (b.progress / b.required) - (a.progress / a.required))
        .slice(0, 3),
      statistics: gameState.statistics || { ...this.statistics }
    }
  }

  /**
   * 获取可解锁功能
   * @param {Object} gameState - 游戏状态
   * @returns {Object[]} 可解锁功能列表
   */
  getAvailableUnlocks(gameState) {
    const available = []
    
    Object.entries(this.unlockableContent).forEach(([id, content]) => {
      if (!gameState.unlockedFeatures.has(id) && this.isUnlockAvailable(id, gameState)) {
        available.push({
          id,
          ...content
        })
      }
    })
    
    return available
  }

  /**
   * 检查解锁是否可用
   * @param {string} unlockId - 解锁ID
   * @param {Object} gameState - 游戏状态
   * @returns {boolean} 是否可用
   */
  isUnlockAvailable(unlockId, gameState) {
    // 基础功能默认可用
    const basicFeatures = ['advanced_pollination', 'gene_analysis_tool']
    if (basicFeatures.includes(unlockId)) {
      return true
    }
    
    // 检查成就条件
    const unlockConditions = {
      'seasonal_bonuses': () => {
        const seasonalAchievement = gameState.achievements[AchievementType.SEASONAL_GARDENER]
        return seasonalAchievement && seasonalAchievement.unlocked
      },
      'natural_pest_control': () => {
        const pestAchievement = gameState.achievements[AchievementType.PEST_CONTROL]
        return pestAchievement && pestAchievement.unlocked
      },
      'advanced_hybridization': () => {
        const hybridAchievement = gameState.achievements[AchievementType.HYBRID_SPECIALIST]
        return hybridAchievement && hybridAchievement.unlocked
      },
      'legendary_flowers': () => {
        const rareAchievement = gameState.achievements['rare_flower_hunter']
        return rareAchievement && rareAchievement.unlocked
      },
      'expanded_garden': () => {
        const gardenAchievement = gameState.achievements['garden_architect']
        return gardenAchievement && gardenAchievement.unlocked
      },
      'accelerated_growth': () => {
        const speedAchievement = gameState.achievements['speed_breeder']
        return speedAchievement && speedAchievement.unlocked
      }
    }
    
    const condition = unlockConditions[unlockId]
    return condition ? condition() : true
  }

  /**
   * 解锁功能
   * @param {Object} gameState - 游戏状态
   * @param {string} featureId - 功能ID
   * @returns {boolean} 是否成功解锁
   */
  unlockFeature(gameState, featureId) {
    if (this.isUnlockAvailable(featureId, gameState) && !gameState.unlockedFeatures.has(featureId)) {
      gameState.unlockedFeatures.add(featureId)
      return true
    }
    return false
  }

  /**
   * 获取功能效果
   * @param {string} featureId - 功能ID
   * @returns {Object|null} 功能效果
   */
  getFeatureEffect(featureId) {
    const feature = this.unlockableContent[featureId]
    return feature ? feature.effect : null
  }

  /**
   * 获取花卉名称
   * @param {string} flowerId - 花卉ID
   * @returns {string} 花卉名称
   */
  getFlowerName(flowerId) {
    const names = {
      rainbow: '彩虹花',
      black: '黑色花',
      golden: '金色花',
      white: '白色花'
    }
    return names[flowerId] || flowerId
  }

  /**
   * 记录统计事件
   * @param {Object} gameState - 游戏状态
   * @param {string} eventType - 事件类型
   * @param {number} value - 事件值
   */
  recordEvent(gameState, eventType, value = 1) {
    if (!gameState.statistics) {
      gameState.statistics = { ...this.statistics }
    }
    
    switch (eventType) {
      case 'pollination':
        gameState.statistics.pollinations += value
        break
      case 'pest_outbreak':
        gameState.statistics.pestOutbreaks += value
        break
      case 'pest_controlled':
        gameState.statistics.pestsControlled += value
        break
      case 'seed_collected':
        gameState.statistics.seedsCollected += value
        break
      case 'plant_grown':
        gameState.statistics.plantsGrown += value
        break
    }
  }
}

export default AchievementSystem