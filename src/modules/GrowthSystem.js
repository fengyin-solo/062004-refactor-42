import { GrowthStage, SeasonType } from '../types'

/**
 * 生长系统模块 - 处理植物的生长周期和状态变化
 */
export class GrowthSystem {
  constructor() {
    // 生长阶段配置
    this.stageConfig = {
      [GrowthStage.SEED]: {
        name: '种子',
        icon: '🌰',
        description: '等待播种的种子',
        minDuration: 0,
        maxDuration: 0
      },
      [GrowthStage.GERMINATION]: {
        name: '发芽',
        icon: '🌱',
        description: '种子正在发芽',
        minDuration: 1,
        maxDuration: 2,
        waterNeed: 1,
        fertilizerNeed: 0
      },
      [GrowthStage.SEEDLING]: {
        name: '幼苗',
        icon: '🌿',
        description: '幼苗正在生长',
        minDuration: 2,
        maxDuration: 3,
        waterNeed: 2,
        fertilizerNeed: 1
      },
      [GrowthStage.MATURITY]: {
        name: '成熟',
        icon: '🌳',
        description: '植物已成熟，准备开花',
        minDuration: 1,
        maxDuration: 2,
        waterNeed: 1,
        fertilizerNeed: 1
      },
      [GrowthStage.FLOWERING]: {
        name: '开花',
        icon: '🌸',
        description: '正在开花，可以授粉',
        minDuration: 2,
        maxDuration: 4,
        waterNeed: 2,
        fertilizerNeed: 0
      },
      [GrowthStage.FRUITING]: {
        name: '结籽',
        icon: '💫',
        description: '正在结籽，可以收获种子',
        minDuration: 1,
        maxDuration: 2,
        waterNeed: 1,
        fertilizerNeed: 1
      },
      [GrowthStage.WITHERED]: {
        name: '枯萎',
        icon: '🍂',
        description: '植物已枯萎',
        minDuration: Infinity,
        maxDuration: Infinity,
        waterNeed: 0,
        fertilizerNeed: 0
      }
    }

    // 季节生长加成
    this.seasonBonuses = {
      [SeasonType.SPRING]: {
        growthMultiplier: 1.5,
        pestResistance: 0.8,
        waterConsumption: 0.9
      },
      [SeasonType.SUMMER]: {
        growthMultiplier: 1.2,
        pestResistance: 1.2,
        waterConsumption: 1.5
      },
      [SeasonType.AUTUMN]: {
        growthMultiplier: 1.0,
        pestResistance: 1.0,
        waterConsumption: 1.0
      },
      [SeasonType.WINTER]: {
        growthMultiplier: 0.5,
        pestResistance: 0.5,
        waterConsumption: 0.5
      }
    }

    // 植物类型特定配置
    this.plantTypeConfig = {
      1: { // 红色花
        baseGrowthRate: 1.0,
        pestSusceptibility: 0.8,
        seasonPreferences: { [SeasonType.SUMMER]: 1.3 }
      },
      2: { // 黄色花
        baseGrowthRate: 1.1,
        pestSusceptibility: 0.9,
        seasonPreferences: { [SeasonType.SPRING]: 1.3 }
      },
      3: { // 蓝色花
        baseGrowthRate: 0.9,
        pestSusceptibility: 0.7,
        seasonPreferences: { [SeasonType.AUTUMN]: 1.3 }
      },
      4: { // 橙色花
        baseGrowthRate: 1.0,
        pestSusceptibility: 1.0,
        seasonPreferences: { [SeasonType.SUMMER]: 1.2 }
      },
      5: { // 紫色花
        baseGrowthRate: 0.9,
        pestSusceptibility: 0.8,
        seasonPreferences: { [SeasonType.AUTUMN]: 1.2 }
      },
      6: { // 绿色花
        baseGrowthRate: 1.2,
        pestSusceptibility: 0.6,
        seasonPreferences: { [SeasonType.SPRING]: 1.2 }
      },
      7: { // 黑色花
        baseGrowthRate: 0.7,
        pestSusceptibility: 1.5,
        seasonPreferences: { [SeasonType.WINTER]: 1.5 }
      },
      8: { // 白色花
        baseGrowthRate: 1.0,
        pestSusceptibility: 0.8,
        seasonPreferences: { [SeasonType.WINTER]: 1.2 }
      },
      9: { // 彩虹花
        baseGrowthRate: 1.5,
        pestSusceptibility: 0.5,
        seasonPreferences: {}
      },
      10: { // 金色花
        baseGrowthRate: 0.8,
        pestSusceptibility: 0.7,
        seasonPreferences: {}
      }
    }
  }

  /**
   * 初始化植物生长状态
   * @param {Plant} plant - 植物对象
   * @param {SeasonType} currentSeason - 当前季节
   */
  initializeGrowth(plant, currentSeason) {
    const config = this.getPlantConfig(plant.typeId)
    const seasonBonus = this.seasonBonuses[currentSeason]
    
    plant.stage = GrowthStage.GERMINATION
    plant.stageIcon = this.stageConfig[GrowthStage.GERMINATION].icon
    plant.stageText = this.stageConfig[GrowthStage.GERMINATION].name
    plant.growthProgress = 0
    plant.createdAt = Date.now()
    plant.matureAt = this.calculateMatureTime(plant, currentSeason)
    plant.watered = false
    plant.fertilized = false
    plant.hasPest = false
    plant.hasDisease = false
    plant.generation = plant.generation || 0
  }

  /**
   * 计算植物成熟时间
   * @param {Plant} plant - 植物对象
   * @param {SeasonType} currentSeason - 当前季节
   * @returns {number} 成熟时间（时间戳）
   */
  calculateMatureTime(plant, currentSeason) {
    const config = this.getPlantConfig(plant.typeId)
    const seasonBonus = this.seasonBonuses[currentSeason]
    const seasonPreference = config.seasonPreferences[currentSeason] || 1.0
    
    let totalDays = 0
    for (let stage = GrowthStage.GERMINATION; stage < GrowthStage.FLOWERING; stage++) {
      const stageConfig = this.stageConfig[stage]
      totalDays += (stageConfig.minDuration + stageConfig.maxDuration) / 2
    }
    
    // 应用所有加成
    const growthMultiplier = config.baseGrowthRate * seasonBonus.growthMultiplier * seasonPreference
    const adjustedDays = totalDays / growthMultiplier
    
    return Date.now() + adjustedDays * 86400000 // 转换为毫秒
  }

  /**
   * 处理植物每日生长
   * @param {Plant} plant - 植物对象
   * @param {SeasonType} currentSeason - 当前季节
   * @param {Object} resources - 资源状态
   * @returns {Object} 生长结果
   */
  processDailyGrowth(plant, currentSeason, resources) {
    if (plant.stage === GrowthStage.WITHERED) {
      return { stageChanged: false, newStage: null, producedSeeds: 0 }
    }

    const config = this.getPlantConfig(plant.typeId)
    const seasonBonus = this.seasonBonuses[currentSeason]
    const currentStageConfig = this.stageConfig[plant.stage]
    
    // 计算生长因子
    let growthFactor = config.baseGrowthRate
    
    // 季节加成
    growthFactor *= seasonBonus.growthMultiplier
    growthFactor *= config.seasonPreferences[currentSeason] || 1.0
    
    // 水分影响
    if (plant.watered) {
      growthFactor *= 1.5
    } else {
      growthFactor *= 0.5
    }
    
    // 肥料影响
    if (plant.fertilized) {
      growthFactor *= 1.3
    }
    
    // 虫害影响
    if (plant.hasPest) {
      growthFactor *= 0.5
    }
    
    // 病害影响
    if (plant.hasDisease) {
      growthFactor *= 0.3
    }
    
    // 计算生长进度
    plant.growthProgress += growthFactor / currentStageConfig.maxDuration
    
    // 检查是否进入下一阶段
    if (plant.growthProgress >= 1) {
      return this.advanceToNextStage(plant, currentSeason)
    }
    
    // 重置每日状态
    plant.watered = false
    plant.fertilized = false
    
    return { stageChanged: false, newStage: plant.stage, producedSeeds: 0 }
  }

  /**
   * 进入下一生长阶段
   * @param {Plant} plant - 植物对象
   * @param {SeasonType} currentSeason - 当前季节
   * @returns {Object} 阶段变化结果
   */
  advanceToNextStage(plant, currentSeason) {
    const nextStage = plant.stage + 1
    let producedSeeds = 0
    
    // 处理开花到结籽的种子生产
    if (plant.stage === GrowthStage.FLOWERING && nextStage === GrowthStage.FRUITING) {
      producedSeeds = this.calculateSeedProduction(plant, currentSeason)
    }
    
    // 处理枯萎
    if (nextStage > GrowthStage.WITHERED) {
      plant.stage = GrowthStage.WITHERED
    } else {
      plant.stage = nextStage
    }
    
    plant.growthProgress = 0
    plant.stageIcon = this.stageConfig[plant.stage].icon
    plant.stageText = this.stageConfig[plant.stage].name
    plant.watered = false
    plant.fertilized = false
    
    return {
      stageChanged: true,
      newStage: plant.stage,
      producedSeeds,
      stageName: this.stageConfig[plant.stage].name
    }
  }

  /**
   * 计算种子产量
   * @param {Plant} plant - 植物对象
   * @param {SeasonType} currentSeason - 当前季节
   * @returns {number} 种子数量
   */
  calculateSeedProduction(plant, currentSeason) {
    const config = this.getPlantConfig(plant.typeId)
    const seasonBonus = this.seasonBonuses[currentSeason]
    
    let baseSeeds = 2
    
    // 根据基因稀有度调整
    if (plant.gene.includes('*')) { // 彩虹基因
      baseSeeds = 1
    } else if (plant.gene.includes('K') && this.isHomozygous(plant.gene)) { // 纯合黑色基因
      baseSeeds = 1
    } else if (this.isHomozygous(plant.gene)) { // 纯合子
      baseSeeds = 3
    }
    
    // 季节加成
    baseSeeds *= seasonBonus.growthMultiplier
    
    // 水分和肥料影响
    if (plant.watered) baseSeeds *= 1.5
    if (plant.fertilized) baseSeeds *= 1.2
    
    return Math.floor(baseSeeds)
  }

  /**
   * 检查植物是否需要浇水
   * @param {Plant} plant - 植物对象
   * @returns {boolean} 是否需要浇水
   */
  needsWater(plant) {
    if (plant.stage === GrowthStage.WITHERED) return false
    
    const stageConfig = this.stageConfig[plant.stage]
    return stageConfig.waterNeed > 0 && !plant.watered
  }

  /**
   * 检查植物是否需要施肥
   * @param {Plant} plant - 植物对象
   * @returns {boolean} 是否需要施肥
   */
  needsFertilizer(plant) {
    if (plant.stage === GrowthStage.WITHERED) return false
    
    const stageConfig = this.stageConfig[plant.stage]
    return stageConfig.fertilizerNeed > 0 && !plant.fertilized
  }

  /**
   * 给植物浇水
   * @param {Plant} plant - 植物对象
   * @returns {boolean} 是否成功浇水
   */
  waterPlant(plant) {
    if (this.needsWater(plant)) {
      plant.watered = true
      return true
    }
    return false
  }

  /**
   * 给植物施肥
   * @param {Plant} plant - 植物对象
   * @returns {boolean} 是否成功施肥
   */
  fertilizePlant(plant) {
    if (this.needsFertilizer(plant)) {
      plant.fertilized = true
      return true
    }
    return false
  }

  /**
   * 检查植物是否可以授粉
   * @param {Plant} plant - 植物对象
   * @returns {boolean} 是否可以授粉
   */
  canPollinate(plant) {
    return plant.stage === GrowthStage.FLOWERING && !plant.hasPest && !plant.hasDisease
  }

  /**
   * 检查植物是否可以收获种子
   * @param {Plant} plant - 植物对象
   * @returns {boolean} 是否可以收获种子
   */
  canHarvestSeeds(plant) {
    return plant.stage === GrowthStage.FRUITING
  }

  /**
   * 计算植物健康状况
   * @param {Plant} plant - 植物对象
   * @returns {number} 健康值 (0-100)
   */
  calculateHealth(plant) {
    let health = 100
    
    if (plant.hasPest) health -= 30
    if (plant.hasDisease) health -= 40
    if (!plant.watered && this.needsWater(plant)) health -= 20
    if (!plant.fertilized && this.needsFertilizer(plant)) health -= 15
    if (plant.stage === GrowthStage.WITHERED) health = 0
    
    return Math.max(0, Math.min(100, health))
  }

  /**
   * 获取植物配置
   * @param {number} plantTypeId - 植物类型ID
   * @returns {Object} 植物配置
   */
  getPlantConfig(plantTypeId) {
    return this.plantTypeConfig[plantTypeId] || this.plantTypeConfig[1]
  }

  /**
   * 检查是否为纯合子
   * @param {string} genotype - 基因型
   * @returns {boolean} 是否为纯合子
   */
  isHomozygous(genotype) {
    const genes = genotype.split('')
    return genes.every(gene => gene === genes[0])
  }

  /**
   * 获取阶段配置
   * @param {GrowthStage} stage - 生长阶段
   * @returns {Object} 阶段配置
   */
  getStageConfig(stage) {
    return this.stageConfig[stage] || this.stageConfig[GrowthStage.WITHERED]
  }
}

export default GrowthSystem
