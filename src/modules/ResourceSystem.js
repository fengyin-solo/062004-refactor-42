import { ResourceType, SeasonType } from '../types'

/**
 * 资源管理系统模块 - 处理游戏中各种资源的生产、消耗和管理
 */
export class ResourceSystem {
  constructor() {
    // 资源基础配置
    this.resourceConfig = {
      [ResourceType.WATER]: {
        name: '水资源',
        icon: '💧',
        maxAmount: 50,
        baseRegeneration: 1,
        seasonalRates: {
          [SeasonType.SPRING]: 2,
          [SeasonType.SUMMER]: 0.5,
          [SeasonType.AUTUMN]: 1.5,
          [SeasonType.WINTER]: 0.8
        }
      },
      [ResourceType.FERTILIZER]: {
        name: '肥料',
        icon: '🌾',
        maxAmount: 30,
        baseRegeneration: 0.5,
        seasonalRates: {
          [SeasonType.SPRING]: 1.0,
          [SeasonType.SUMMER]: 0.5,
          [SeasonType.AUTUMN]: 2.0,
          [SeasonType.WINTER]: 0.3
        }
      },
      [ResourceType.PESTICIDE]: {
        name: '农药',
        icon: '🧪',
        maxAmount: 20,
        baseRegeneration: 0.2,
        seasonalRates: {
          [SeasonType.SPRING]: 0.3,
          [SeasonType.SUMMER]: 0.5,
          [SeasonType.AUTUMN]: 0.3,
          [SeasonType.WINTER]: 0.1
        }
      },
      [ResourceType.LADYBUG]: {
        name: '瓢虫',
        icon: '🐞',
        maxAmount: 10,
        baseRegeneration: 0.1,
        seasonalRates: {
          [SeasonType.SPRING]: 0.2,
          [SeasonType.SUMMER]: 0.3,
          [SeasonType.AUTUMN]: 0.1,
          [SeasonType.WINTER]: 0.0
        }
      },
      [ResourceType.COMPOST]: {
        name: '堆肥',
        icon: '🥬',
        maxAmount: 40,
        baseRegeneration: 0.8,
        seasonalRates: {
          [SeasonType.SPRING]: 1.0,
          [SeasonType.SUMMER]: 0.6,
          [SeasonType.AUTUMN]: 1.5,
          [SeasonType.WINTER]: 0.4
        }
      }
    }

    // 资源消耗配置
    this.costConfig = {
      WATERING: { [ResourceType.WATER]: 1 },
      FERTILIZING: { [ResourceType.FERTILIZER]: 1 },
      PESTICIDE_USE: { [ResourceType.PESTICIDE]: 1 },
      LADYBUG_DEPLOY: { [ResourceType.LADYBUG]: 1 },
      COMPOST_PRODUCTION: { [ResourceType.COMPOST]: 2 },
      FERTILIZER_PRODUCTION: { [ResourceType.COMPOST]: 3 }
    }

    // 资源转换配方
    this.recipes = {
      FERTILIZER_FROM_COMPOST: {
        input: { [ResourceType.COMPOST]: 3 },
        output: { [ResourceType.FERTILIZER]: 2 },
        time: 1 // 天数
      },
      PESTICIDE_FROM_CHEMICALS: {
        input: {}, // 需要解锁化学设施
        output: { [ResourceType.PESTICIDE]: 5 },
        time: 2
      },
      LADYBUG_BREEDING: {
        input: { [ResourceType.WATER]: 2, [ResourceType.FERTILIZER]: 1 },
        output: { [ResourceType.LADYBUG]: 1 },
        time: 3
      }
    }

    // 设施解锁状态
    this.unlockedFacilities = new Set([
      'COMPOST_BIN',
      'BASIC_FERTILIZER_MAKER'
    ])
  }

  /**
   * 初始化资源状态
   * @returns {Object.<ResourceType, number>} 初始资源状态
   */
  initializeResources() {
    const resources = {}
    
    Object.values(ResourceType).forEach(type => {
      const config = this.resourceConfig[type]
      resources[type] = Math.floor(config.maxAmount * 0.3) // 初始30%
    })
    
    return resources
  }

  /**
   * 处理资源每日再生
   * @param {Object.<ResourceType, number>} resources - 当前资源状态
   * @param {SeasonType} currentSeason - 当前季节
   * @param {Object} gameState - 游戏状态
   */
  processDailyRegeneration(resources, currentSeason, gameState) {
    Object.entries(resources).forEach(([type, amount]) => {
      const config = this.resourceConfig[type]
      if (!config) return

      const seasonalRate = config.seasonalRates[currentSeason] || 1.0
      const regeneration = config.baseRegeneration * seasonalRate
      
      // 应用设施加成
      const facilityBonus = this.getFacilityBonus(type, gameState)
      const totalRegeneration = regeneration * facilityBonus
      
      const newAmount = amount + totalRegeneration
      resources[type] = Math.min(Math.max(0, Math.floor(newAmount)), config.maxAmount)
    })
  }

  /**
   * 获取设施加成
   * @param {ResourceType} resourceType - 资源类型
   * @param {Object} gameState - 游戏状态
   * @returns {number} 加成倍数
   */
  getFacilityBonus(resourceType, gameState) {
    let bonus = 1.0
    
    // 堆肥桶加成
    if (resourceType === ResourceType.COMPOST && this.unlockedFacilities.has('COMPOST_BIN')) {
      bonus += 0.5
    }
    
    // 高级肥料厂加成
    if (resourceType === ResourceType.FERTILIZER && this.unlockedFacilities.has('ADVANCED_FERTILIZER_PLANT')) {
      bonus += 0.8
    }
    
    // 水处理设施加成
    if (resourceType === ResourceType.WATER && this.unlockedFacilities.has('WATER_TREATMENT_PLANT')) {
      bonus += 0.3
    }
    
    return bonus
  }

  /**
   * 检查是否有足够资源执行操作
   * @param {Object.<ResourceType, number>} resources - 当前资源状态
   * @param {string} action - 操作类型
   * @returns {boolean} 是否有足够资源
   */
  hasEnoughResources(resources, action) {
    const costs = this.costConfig[action]
    if (!costs) return false

    return Object.entries(costs).every(([type, cost]) => {
      return resources[type] >= cost
    })
  }

  /**
   * 消耗资源
   * @param {Object.<ResourceType, number>} resources - 当前资源状态
   * @param {string} action - 操作类型
   * @returns {boolean} 是否成功消耗
   */
  consumeResources(resources, action) {
    if (!this.hasEnoughResources(resources, action)) {
      return false
    }

    const costs = this.costConfig[action]
    Object.entries(costs).forEach(([type, cost]) => {
      resources[type] = Math.max(0, resources[type] - cost)
    })

    return true
  }

  /**
   * 添加资源
   * @param {Object.<ResourceType, number>} resources - 当前资源状态
   * @param {ResourceType} type - 资源类型
   * @param {number} amount - 添加数量
   * @returns {number} 实际添加的数量
   */
  addResource(resources, type, amount) {
    const config = this.resourceConfig[type]
    if (!config) return 0

    const currentAmount = resources[type] || 0
    const newAmount = Math.min(currentAmount + amount, config.maxAmount)
    const added = newAmount - currentAmount
    
    resources[type] = newAmount
    return added
  }

  /**
   * 执行资源转换
   * @param {Object.<ResourceType, number>} resources - 当前资源状态
   * @param {string} recipeId - 配方ID
   * @returns {Object} 转换结果
   */
  craftResource(resources, recipeId) {
    const recipe = this.recipes[recipeId]
    if (!recipe) {
      return { success: false, error: '未知配方' }
    }

    // 检查是否有足够输入资源
    const hasEnough = Object.entries(recipe.input).every(([type, required]) => {
      return resources[type] >= required
    })

    if (!hasEnough) {
      return { success: false, error: '资源不足' }
    }

    // 消耗输入资源
    Object.entries(recipe.input).forEach(([type, required]) => {
      resources[type] -= required
    })

    // 生产输出资源
    Object.entries(recipe.output).forEach(([type, amount]) => {
      this.addResource(resources, type, amount)
    })

    return { success: true, recipe: recipeId, timeRequired: recipe.time }
  }

  /**
   * 检查资源是否已满
   * @param {Object.<ResourceType, number>} resources - 当前资源状态
   * @param {ResourceType} type - 资源类型
   * @returns {boolean} 是否已满
   */
  isResourceFull(resources, type) {
    const config = this.resourceConfig[type]
    const currentAmount = resources[type] || 0
    
    return currentAmount >= config.maxAmount
  }

  /**
   * 获取资源状态摘要
   * @param {Object.<ResourceType, number>} resources - 当前资源状态
   * @returns {Object[]} 资源摘要数组
   */
  getResourceSummary(resources) {
    return Object.entries(resources).map(([type, amount]) => {
      const config = this.resourceConfig[type]
      const percentage = (amount / config.maxAmount) * 100
      
      return {
        type,
        name: config.name,
        icon: config.icon,
        amount,
        maxAmount: config.maxAmount,
        percentage: Math.round(percentage),
        isFull: amount >= config.maxAmount,
        isLow: amount < config.maxAmount * 0.2
      }
    })
  }

  /**
   * 处理特殊事件的资源变化
   * @param {Object.<ResourceType, number>} resources - 当前资源状态
   * @param {string} eventType - 事件类型
   * @param {SeasonType} currentSeason - 当前季节
   */
  handleEventResources(resources, eventType, currentSeason) {
    switch (eventType) {
      case 'RAIN': {
        const rainAmount = Math.floor(Math.random() * 8) + 5
        this.addResource(resources, ResourceType.WATER, rainAmount)
        break
      }
      case 'HEAVY_RAIN': {
        const rainAmount = Math.floor(Math.random() * 15) + 10
        this.addResource(resources, ResourceType.WATER, rainAmount)
        // 可能导致肥料流失
        if (Math.random() < 0.3) {
          resources[ResourceType.FERTILIZER] = Math.max(0, resources[ResourceType.FERTILIZER] - 2)
        }
        break
      }
      case 'DROUGHT': {
        const waterLoss = Math.floor(Math.random() * 6) + 2
        resources[ResourceType.WATER] = Math.max(0, resources[ResourceType.WATER] - waterLoss)
        break
      }
      case 'COMPOST_DISCOVERY': {
        const compostAmount = Math.floor(Math.random() * 5) + 3
        this.addResource(resources, ResourceType.COMPOST, compostAmount)
        break
      }
      case 'PEST_OUTBREAK': {
        // 增加农药需求
        if (Math.random() < 0.5) {
          this.addResource(resources, ResourceType.PESTICIDE, 1)
        }
        break
      }
    }
  }

  /**
   * 解锁新设施
   * @param {string} facilityId - 设施ID
   * @returns {boolean} 是否成功解锁
   */
  unlockFacility(facilityId) {
    if (!this.unlockedFacilities.has(facilityId)) {
      this.unlockedFacilities.add(facilityId)
      return true
    }
    return false
  }

  /**
   * 检查设施是否已解锁
   * @param {string} facilityId - 设施ID
   * @returns {boolean} 是否已解锁
   */
  isFacilityUnlocked(facilityId) {
    return this.unlockedFacilities.has(facilityId)
  }

  /**
   * 获取可用配方
   * @returns {Object[]} 可用配方列表
   */
  getAvailableRecipes() {
    return Object.entries(this.recipes)
      .filter(([id, recipe]) => this.isRecipeAvailable(id))
      .map(([id, recipe]) => ({
        id,
        name: this.getRecipeName(id),
        input: recipe.input,
        output: recipe.output,
        time: recipe.time
      }))
  }

  /**
   * 检查配方是否可用
   * @param {string} recipeId - 配方ID
   * @returns {boolean} 是否可用
   */
  isRecipeAvailable(recipeId) {
    // 基础配方默认可用
    if (recipeId === 'FERTILIZER_FROM_COMPOST') {
      return this.isFacilityUnlocked('BASIC_FERTILIZER_MAKER')
    }
    
    if (recipeId === 'LADYBUG_BREEDING') {
      return this.isFacilityUnlocked('INSECTARY') || true // 默认可用
    }
    
    return false
  }

  /**
   * 获取配方名称
   * @param {string} recipeId - 配方ID
   * @returns {string} 配方名称
   */
  getRecipeName(recipeId) {
    const names = {
      'FERTILIZER_FROM_COMPOST': '堆肥制肥料',
      'PESTICIDE_FROM_CHEMICALS': '化学农药生产',
      'LADYBUG_BREEDING': '瓢虫繁殖'
    }
    return names[recipeId] || recipeId
  }
}

export default ResourceSystem
