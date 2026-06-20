import { ResourceType, SeasonType } from '../types'

/**
 * 生态系统模块 - 处理虫害、益虫和生态平衡
 */
export class EcosystemSystem {
  constructor() {
    // 害虫类型配置
    this.pestTypes = {
      aphid: {
        name: '蚜虫',
        icon: '🐜',
        description: '吸食植物汁液，影响生长',
        damageRate: 0.2,
        spreadRate: 0.3,
        seasonalActivity: {
          spring: 0.6,
          summer: 0.9,
          autumn: 0.7,
          winter: 0.2
        },
        pesticideEffectiveness: 0.9,
        naturalPredators: ['ladybug'],
        susceptibility: { red: 0.8, yellow: 0.6, blue: 0.4, rare: 0.9 }
      },
      caterpillar: {
        name: '毛毛虫',
        icon: '🐛',
        description: '啃食叶片，严重影响植物健康',
        damageRate: 0.4,
        spreadRate: 0.15,
        seasonalActivity: {
          spring: 0.7,
          summer: 0.8,
          autumn: 0.5,
          winter: 0.1
        },
        pesticideEffectiveness: 0.8,
        naturalPredators: ['bird'],
        susceptibility: { red: 0.4, yellow: 0.8, blue: 0.6, rare: 0.7 }
      },
      fungus: {
        name: '真菌',
        icon: '🦠',
        description: '导致植物病害，传播迅速',
        damageRate: 0.3,
        spreadRate: 0.4,
        seasonalActivity: {
          spring: 0.8,
          summer: 0.5,
          autumn: 0.9,
          winter: 0.3
        },
        pesticideEffectiveness: 0.6,
        naturalPredators: [],
        susceptibility: { red: 0.5, yellow: 0.5, blue: 0.7, rare: 0.8 }
      },
      spiderMite: {
        name: '红蜘蛛',
        icon: '🕷️',
        description: '干旱天气爆发，吸食植物汁液',
        damageRate: 0.25,
        spreadRate: 0.35,
        seasonalActivity: {
          spring: 0.4,
          summer: 0.9,
          autumn: 0.6,
          winter: 0.1
        },
        pesticideEffectiveness: 0.7,
        naturalPredators: ['ladybug', 'predatoryMite'],
        susceptibility: { red: 0.7, yellow: 0.4, blue: 0.8, rare: 0.6 }
      }
    }

    // 益虫类型配置
    this.beneficialInsects = {
      ladybug: {
        name: '瓢虫',
        icon: '🐞',
        description: '捕食蚜虫和红蜘蛛',
        effectiveness: 0.8,
        dailyConsumption: 2,
        lifespan: 14,
        seasonalActivity: {
          spring: 0.9,
          summer: 0.8,
          autumn: 0.6,
          winter: 0.3
        },
        cost: { [ResourceType.WATER]: 2, [ResourceType.FERTILIZER]: 1 }
      },
      predatoryMite: {
        name: '捕食螨',
        icon: '🕷️',
        description: '专门捕食红蜘蛛',
        effectiveness: 0.9,
        dailyConsumption: 1,
        lifespan: 10,
        seasonalActivity: {
          spring: 0.7,
          summer: 0.9,
          autumn: 0.8,
          winter: 0.2
        },
        cost: { [ResourceType.WATER]: 1, [ResourceType.COMPOST]: 2 }
      },
      bee: {
        name: '蜜蜂',
        icon: '🐝',
        description: '帮助授粉，提高杂交成功率',
        effectiveness: 0.3,
        dailyConsumption: 3,
        lifespan: 21,
        seasonalActivity: {
          spring: 0.9,
          summer: 0.8,
          autumn: 0.5,
          winter: 0.1
        },
        cost: { [ResourceType.WATER]: 3, [ResourceType.FERTILIZER]: 2 }
      }
    }

    // 生态平衡配置
    this.ecologyConfig = {
      baseOutbreakChance: 0.15,
      balanceThreshold: 0.7,
      pestSpreadRadius: 2,
      naturalControlEffectiveness: 0.6,
      resistanceBonus: 0.2
    }

    // 当前虫害爆发状态
    this.activeOutbreaks = new Map()
  }

  /**
   * 初始化生态系统
   * @returns {Object} 初始生态状态
   */
  initializeEcosystem() {
    return {
      pests: new Map(),
      beneficialInsects: new Map(),
      ecologicalBalance: 1.0,
      outbreakHistory: []
    }
  }

  /**
   * 每日生态系统更新
   * @param {Object} gameState - 游戏状态
   * @returns {Object} 生态变化结果
   */
  dailyUpdate(gameState) {
    const result = {
      newOutbreaks: [],
      controlledOutbreaks: [],
      ecologicalChanges: []
    }

    // 检查是否爆发新虫害
    const newOutbreak = this.checkForNewOutbreak(gameState)
    if (newOutbreak) {
      result.newOutbreaks.push(newOutbreak)
    }

    // 传播现有虫害
    const spreadResults = this.spreadPests(gameState)
    result.ecologicalChanges.push(...spreadResults)

    // 应用虫害损害
    const damageResults = this.applyPestDamage(gameState)
    result.ecologicalChanges.push(...damageResults)

    // 益虫控制虫害
    const controlResults = this.applyNaturalControls(gameState)
    result.controlledOutbreaks.push(...controlResults)

    // 更新生态平衡
    const balanceChange = this.updateEcologicalBalance(gameState)
    if (balanceChange !== 0) {
      result.ecologicalChanges.push({
        type: 'balance_change',
        value: balanceChange,
        newBalance: gameState.ecologicalBalance
      })
    }

    return result
  }

  /**
   * 检查是否爆发新虫害
   * @param {Object} gameState - 游戏状态
   * @returns {Object|null} 新虫害爆发
   */
  checkForNewOutbreak(gameState) {
    const season = gameState.currentSeason
    const random = Math.random()
    
    // 基础爆发概率受生态平衡影响
    const baseChance = this.ecologyConfig.baseOutbreakChance * (2 - gameState.ecologicalBalance)
    
    if (random > baseChance) {
      return null
    }

    // 选择虫害类型（基于季节活跃度）
    const pestTypes = Object.entries(this.pestTypes)
      .map(([id, pest]) => ({
        id,
        pest,
        weight: pest.seasonalActivity[season] || 0.5
      }))
      .filter(p => p.weight > 0)
    
    if (pestTypes.length === 0) {
      return null
    }

    // 按权重随机选择虫害
    const totalWeight = pestTypes.reduce((sum, p) => sum + p.weight, 0)
    let randomWeight = Math.random() * totalWeight
    
    let selectedPest = null
    for (const pest of pestTypes) {
      randomWeight -= pest.weight
      if (randomWeight <= 0) {
        selectedPest = pest
        break
      }
    }

    if (!selectedPest) {
      return null
    }

    // 选择受感染植物
    const susceptiblePlants = this.getSusceptiblePlants(gameState, selectedPest.id)
    if (susceptiblePlants.length === 0) {
      return null
    }

    const infectedPlant = susceptiblePlants[Math.floor(Math.random() * susceptiblePlants.length)]
    
    // 记录爆发
    const outbreakId = `outbreak_${Date.now()}`
    this.activeOutbreaks.set(outbreakId, {
      id: outbreakId,
      pestType: selectedPest.id,
      infectedPlants: new Set([infectedPlant.id]),
      severity: 1.0,
      startTime: gameState.dayCount
    })

    // 感染植物
    infectedPlant.hasPest = true
    infectedPlant.pestType = selectedPest.id
    
    return {
      id: outbreakId,
      pestType: selectedPest.id,
      pestName: selectedPest.pest.name,
      infectedPlant: infectedPlant.id,
      severity: 1.0,
      description: `${selectedPest.pest.name}爆发了！`
    }
  }

  /**
   * 获取易受感染的植物
   * @param {Object} gameState - 游戏状态
   * @param {string} pestType - 虫害类型
   * @returns {Plant[]} 易受感染植物列表
   */
  getSusceptiblePlants(gameState, pestType) {
    const pestConfig = this.pestTypes[pestType]
    
    return gameState.garden
      .filter(plot => plot.plant && plot.plant.stage < 6 && !plot.plant.hasPest)
      .map(plot => plot.plant)
      .filter(plant => {
        // 根据植物类型计算易感性
        let susceptibility = 0.5
        
        if (plant.gene.includes('*') || plant.gene.includes('K')) {
          susceptibility = pestConfig.susceptibility.rare
        } else if (plant.gene.includes('R')) {
          susceptibility = pestConfig.susceptibility.red
        } else if (plant.gene.includes('Y')) {
          susceptibility = pestConfig.susceptibility.yellow
        } else if (plant.gene.includes('B')) {
          susceptibility = pestConfig.susceptibility.blue
        }
        
        // 健康植物抵抗力更强
        if (plant.watered && plant.fertilized) {
          susceptibility *= 0.7
        }
        
        return Math.random() < susceptibility
      })
  }

  /**
   * 传播虫害
   * @param {Object} gameState - 游戏状态
   * @returns {Object[]} 传播结果
   */
  spreadPests(gameState) {
    const results = []
    const gridSize = 6
    
    gameState.garden.forEach((plot, index) => {
      if (!plot.plant || !plot.plant.hasPest) {
        return
      }

      const pestConfig = this.pestTypes[plot.plant.pestType]
      if (!pestConfig) return

      // 计算传播概率
      const spreadChance = pestConfig.spreadRate * (2 - gameState.ecologicalBalance)
      
      if (Math.random() > spreadChance) {
        return
      }

      // 获取相邻植物
      const adjacentPlants = this.getAdjacentPlants(gameState, index)
      
      adjacentPlants.forEach(adjacentPlot => {
        if (!adjacentPlot.plant || adjacentPlot.plant.hasPest) {
          return
        }

        // 检查是否易感
        const susceptibility = this.getPlantSusceptibility(adjacentPlot.plant, plot.plant.pestType)
        
        if (Math.random() < susceptibility) {
          adjacentPlot.plant.hasPest = true
          adjacentPlot.plant.pestType = plot.plant.pestType
          
          results.push({
            type: 'pest_spread',
            pestType: plot.plant.pestType,
            fromPlant: plot.plant.id,
            toPlant: adjacentPlot.plant.id
          })
        }
      })
    })

    return results
  }

  /**
   * 获取相邻植物
   * @param {Object} gameState - 游戏状态
   * @param {number} plotIndex - 地块索引
   * @returns {GardenPlot[]} 相邻地块
   */
  getAdjacentPlants(gameState, plotIndex) {
    const adjacent = []
    const gridSize = 6
    const x = plotIndex % gridSize
    const y = Math.floor(plotIndex / gridSize)
    
    const directions = [
      { dx: -1, dy: 0 },
      { dx: 1, dy: 0 },
      { dx: 0, dy: -1 },
      { dx: 0, dy: 1 }
    ]
    
    directions.forEach(dir => {
      const newX = x + dir.dx
      const newY = y + dir.dy
      
      if (newX >= 0 && newX < gridSize && newY >= 0 && newY < gridSize) {
        const adjIndex = newY * gridSize + newX
        const adjPlot = gameState.garden[adjIndex]
        
        if (adjPlot && adjPlot.plant) {
          adjacent.push(adjPlot)
        }
      }
    })
    
    return adjacent
  }

  /**
   * 获取植物易感性
   * @param {Plant} plant - 植物对象
   * @param {string} pestType - 虫害类型
   * @returns {number} 易感性值
   */
  getPlantSusceptibility(plant, pestType) {
    const pestConfig = this.pestTypes[pestType]
    if (!pestConfig) return 0.5
    
    let susceptibility = 0.5
    
    if (plant.gene.includes('*') || plant.gene.includes('K')) {
      susceptibility = pestConfig.susceptibility.rare
    } else if (plant.gene.includes('R')) {
      susceptibility = pestConfig.susceptibility.red
    } else if (plant.gene.includes('Y')) {
      susceptibility = pestConfig.susceptibility.yellow
    } else if (plant.gene.includes('B')) {
      susceptibility = pestConfig.susceptibility.blue
    }
    
    // 健康加成
    if (plant.watered && plant.fertilized) {
      susceptibility *= (1 - this.ecologyConfig.resistanceBonus)
    }
    
    return susceptibility
  }

  /**
   * 应用虫害损害
   * @param {Object} gameState - 游戏状态
   * @returns {Object[]} 损害结果
   */
  applyPestDamage(gameState) {
    const results = []
    
    gameState.garden.forEach(plot => {
      if (!plot.plant || !plot.plant.hasPest) {
        return
      }

      const pestConfig = this.pestTypes[plot.plant.pestType]
      if (!pestConfig) return

      // 计算损害
      const baseDamage = pestConfig.damageRate
      const seasonMultiplier = pestConfig.seasonalActivity[gameState.currentSeason] || 1.0
      const totalDamage = baseDamage * seasonMultiplier * (2 - gameState.ecologicalBalance)
      
      // 影响生长进度
      plot.plant.growthProgress = Math.max(0, plot.plant.growthProgress - totalDamage)
      
      // 可能导致疾病
      if (Math.random() < 0.2) {
        plot.plant.hasDisease = true
      }
      
      results.push({
        type: 'pest_damage',
        plantId: plot.plant.id,
        pestType: plot.plant.pestType,
        damage: totalDamage
      })
    })
    
    return results
  }

  /**
   * 应用自然控制（益虫）
   * @param {Object} gameState - 游戏状态
   * @returns {Object[]} 控制结果
   */
  applyNaturalControls(gameState) {
    const results = []
    const beneficialCounts = gameState.beneficialInsects || new Map()
    
    // 统计害虫数量
    const pestCounts = new Map()
    gameState.garden.forEach(plot => {
      if (plot.plant && plot.plant.hasPest) {
        const pestType = plot.plant.pestType
        pestCounts.set(pestType, (pestCounts.get(pestType) || 0) + 1)
      }
    })
    
    // 应用益虫控制
    beneficialCounts.forEach((count, insectType) => {
      const insectConfig = this.beneficialInsects[insectType]
      if (!insectConfig) return

      const seasonEffectiveness = insectConfig.seasonalActivity[gameState.currentSeason] || 1.0
      const totalEffectiveness = insectConfig.effectiveness * seasonEffectiveness
      
      // 检查天敌关系
      Object.entries(this.pestTypes).forEach(([pestType, pestConfig]) => {
        if (pestConfig.naturalPredators.includes(insectType)) {
          const pestsControlled = Math.floor(count * totalEffectiveness * 0.5)
          const currentPests = pestCounts.get(pestType) || 0
          
          if (currentPests > 0 && pestsControlled > 0) {
            const controlled = Math.min(pestsControlled, currentPests)
            
            // 随机选择被控制的害虫
            const infectedPlants = gameState.garden
              .filter(plot => plot.plant && plot.plant.hasPest && plot.plant.pestType === pestType)
              .slice(0, controlled)
            
            infectedPlants.forEach(plot => {
              plot.plant.hasPest = false
              plot.plant.pestType = null
            })
            
            results.push({
              type: 'natural_control',
              insectType,
              pestType,
              controlledCount: controlled,
              effectiveness: totalEffectiveness
            })
          }
        }
      })
    })
    
    return results
  }

  /**
   * 更新生态平衡
   * @param {Object} gameState - 游戏状态
   * @returns {number} 平衡变化值
   */
  updateEcologicalBalance(gameState) {
    const totalPlants = gameState.garden.filter(plot => plot.plant).length
    const healthyPlants = gameState.garden.filter(plot => 
      plot.plant && !plot.plant.hasPest && !plot.plant.hasDisease
    ).length
    
    const pestCount = gameState.garden.filter(plot => 
      plot.plant && plot.plant.hasPest
    ).length
    
    const beneficialCount = Array.from((gameState.beneficialInsects || new Map()).values())
      .reduce((sum, count) => sum + count, 0)
    
    // 计算平衡值
    let balance = 1.0
    
    if (totalPlants > 0) {
      balance = (healthyPlants / totalPlants) * 0.6
    }
    
    if (pestCount > 0) {
      balance -= (pestCount / totalPlants) * 0.3
    }
    
    if (beneficialCount > 0) {
      balance += Math.min(beneficialCount / (pestCount || 1), 1.0) * 0.3
    }
    
    balance = Math.max(0.1, Math.min(1.5, balance))
    const change = balance - (gameState.ecologicalBalance || 1.0)
    
    gameState.ecologicalBalance = balance
    
    return change
  }

  /**
   * 使用农药
   * @param {Object} gameState - 游戏状态
   * @param {string} targetArea - 目标区域（all, plot, radius）
   * @param {number} targetIndex - 目标地块索引
   * @returns {Object} 处理结果
   */
  applyPesticide(gameState, targetArea = 'all', targetIndex = 0) {
    if (gameState.resources.pesticide <= 0) {
      return { success: false, reason: '农药不足' }
    }

    let treatedPlants = 0
    let pestsKilled = 0
    
    // 选择处理区域
    let targetPlots = []
    
    if (targetArea === 'all') {
      targetPlots = gameState.garden
    } else if (targetArea === 'plot' && targetIndex >= 0) {
      targetPlots = [gameState.garden[targetIndex]]
    } else if (targetArea === 'radius' && targetIndex >= 0) {
      targetPlots = this.getPlotsInRadius(gameState, targetIndex)
    }
    
    // 应用农药
    targetPlots.forEach(plot => {
      if (plot.plant && plot.plant.hasPest) {
        const pestConfig = this.pestTypes[plot.plant.pestType]
        const effectiveness = pestConfig ? pestConfig.pesticideEffectiveness : 0.7
        
        if (Math.random() < effectiveness) {
          plot.plant.hasPest = false
          plot.plant.pestType = null
          pestsKilled++
        }
        
        treatedPlants++
      }
    })
    
    // 消耗农药
    gameState.resources.pesticide--
    
    // 影响生态平衡
    gameState.ecologicalBalance = Math.max(0.5, gameState.ecologicalBalance - 0.1)
    
    return {
      success: true,
      treatedPlants,
      pestsKilled,
      ecologicalImpact: -0.1,
      remainingPesticide: gameState.resources.pesticide
    }
  }

  /**
   * 部署益虫
   * @param {Object} gameState - 游戏状态
   * @param {string} insectType - 益虫类型
   * @param {number} count - 数量
   * @returns {Object} 部署结果
   */
  deployBeneficialInsect(gameState, insectType, count) {
    const insectConfig = this.beneficialInsects[insectType]
    if (!insectConfig) {
      return { success: false, reason: '未知的益虫类型' }
    }

    // 检查资源
    const hasResources = Object.entries(insectConfig.cost).every(([type, cost]) => {
      return gameState.resources[type] >= cost * count
    })

    if (!hasResources) {
      return { success: false, reason: '资源不足' }
    }

    // 消耗资源
    Object.entries(insectConfig.cost).forEach(([type, cost]) => {
      gameState.resources[type] -= cost * count
    })

    // 添加益虫
    if (!gameState.beneficialInsects) {
      gameState.beneficialInsects = new Map()
    }

    const currentCount = gameState.beneficialInsects.get(insectType) || 0
    gameState.beneficialInsects.set(insectType, currentCount + count)
    
    // 改善生态平衡
    gameState.ecologicalBalance = Math.min(1.5, gameState.ecologicalBalance + 0.05 * count)
    
    return {
      success: true,
      insectType,
      count,
      remainingResources: gameState.resources,
      ecologicalImpact: 0.05 * count
    }
  }

  /**
   * 获取指定半径内的地块
   * @param {Object} gameState - 游戏状态
   * @param {number} centerIndex - 中心地块索引
   * @param {number} radius - 半径
   * @returns {GardenPlot[]} 地块列表
   */
  getPlotsInRadius(gameState, centerIndex, radius = 2) {
    const plots = []
    const gridSize = 6
    const centerX = centerIndex % gridSize
    const centerY = Math.floor(centerIndex / gridSize)
    
    for (let y = 0; y < gridSize; y++) {
      for (let x = 0; x < gridSize; x++) {
        const distance = Math.sqrt(
          Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2)
        )
        
        if (distance <= radius) {
          const index = y * gridSize + x
          plots.push(gameState.garden[index])
        }
      }
    }
    
    return plots
  }

  /**
   * 获取生态系统状态摘要
   * @param {Object} gameState - 游戏状态
   * @returns {Object} 状态摘要
   */
  getEcosystemSummary(gameState) {
    const pestCounts = new Map()
    let totalPlants = 0
    let unhealthyPlants = 0
    
    gameState.garden.forEach(plot => {
      if (plot.plant) {
        totalPlants++
        if (plot.plant.hasPest || plot.plant.hasDisease) {
          unhealthyPlants++
        }
        if (plot.plant.hasPest) {
          const pestType = plot.plant.pestType
          pestCounts.set(pestType, (pestCounts.get(pestType) || 0) + 1)
        }
      }
    })
    
    const beneficialCounts = gameState.beneficialInsects || new Map()
    
    return {
      ecologicalBalance: gameState.ecologicalBalance || 1.0,
      balanceLevel: this.getBalanceLevel(gameState.ecologicalBalance || 1.0),
      totalPlants,
      unhealthyPlants,
      pestCount: Array.from(pestCounts.entries()).map(([type, count]) => ({
        type,
        name: this.pestTypes[type]?.name || type,
        count
      })),
      beneficialInsects: Array.from(beneficialCounts.entries()).map(([type, count]) => ({
        type,
        name: this.beneficialInsects[type]?.name || type,
        count
      })),
      outbreakRisk: this.calculateOutbreakRisk(gameState)
    }
  }

  /**
   * 获取平衡等级
   * @param {number} balance - 生态平衡值
   * @returns {string} 平衡等级
   */
  getBalanceLevel(balance) {
    if (balance >= 1.2) return 'excellent'
    if (balance >= 0.8) return 'good'
    if (balance >= 0.5) return 'fair'
    return 'poor'
  }

  /**
   * 计算虫害爆发风险
   * @param {Object} gameState - 游戏状态
   * @returns {number} 爆发风险 (0-1)
   */
  calculateOutbreakRisk(gameState) {
    const balance = gameState.ecologicalBalance || 1.0
    const unhealthyRatio = this.getUnhealthyPlantRatio(gameState)
    const seasonRisk = this.getSeasonalOutbreakRisk(gameState.currentSeason)
    
    return Math.min(1.0, (1 - balance) * 0.5 + unhealthyRatio * 0.3 + seasonRisk * 0.2)
  }

  /**
   * 获取不健康植物比例
   * @param {Object} gameState - 游戏状态
   * @returns {number} 不健康植物比例
   */
  getUnhealthyPlantRatio(gameState) {
    const totalPlants = gameState.garden.filter(plot => plot.plant).length
    if (totalPlants === 0) return 0
    
    const unhealthyPlants = gameState.garden.filter(plot => 
      plot.plant && (plot.plant.hasPest || plot.plant.hasDisease)
    ).length
    
    return unhealthyPlants / totalPlants
  }

  /**
   * 获取季节爆发风险
   * @param {SeasonType} season - 季节类型
   * @returns {number} 季节爆发风险
   */
  getSeasonalOutbreakRisk(season) {
    const riskMap = {
      spring: 0.6,
      summer: 0.7,
      autumn: 0.8,
      winter: 0.3
    }
    return riskMap[season] || 0.5
  }
}

export default EcosystemSystem
