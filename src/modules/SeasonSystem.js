import { SeasonType, EventType } from '../types'

/**
 * 季节系统模块 - 处理季节变化和随机事件
 */
export class SeasonSystem {
  constructor() {
    // 季节配置
    this.seasonConfig = {
      [SeasonType.SPRING]: {
        name: '春季',
        displayName: '🌱 春季',
        days: 10,
        description: '万物复苏，植物生长迅速',
        growthMultiplier: 1.5,
        pestProbability: 0.1,
        eventProbabilities: {
          [EventType.RAIN]: 0.4,
          [EventType.SUNNY_DAY]: 0.3,
          [EventType.PEST_OUTBREAK]: 0.05
        },
        color: '#4CAF50',
        effects: {
          waterRegeneration: 1.5,
          fertilizerEffectiveness: 1.2,
          plantResistance: 0.8
        }
      },
      [SeasonType.SUMMER]: {
        name: '夏季',
        displayName: '☀️ 夏季',
        days: 12,
        description: '阳光充足，需注意浇水',
        growthMultiplier: 1.2,
        pestProbability: 0.3,
        eventProbabilities: {
          [EventType.DROUGHT]: 0.3,
          [EventType.SUNNY_DAY]: 0.5,
          [EventType.BLIGHT]: 0.1
        },
        color: '#FF9800',
        effects: {
          waterRegeneration: 0.5,
          fertilizerEffectiveness: 1.0,
          plantResistance: 1.2
        }
      },
      [SeasonType.AUTUMN]: {
        name: '秋季',
        displayName: '🍂 秋季',
        days: 10,
        description: '收获的季节，植物生长平稳',
        growthMultiplier: 1.0,
        pestProbability: 0.2,
        eventProbabilities: {
          [EventType.RAIN]: 0.2,
          [EventType.SUNNY_DAY]: 0.4,
          [EventType.PEST_OUTBREAK]: 0.15
        },
        color: '#E64A19',
        effects: {
          waterRegeneration: 1.0,
          fertilizerEffectiveness: 1.5,
          plantResistance: 1.0
        }
      },
      [SeasonType.WINTER]: {
        name: '冬季',
        displayName: '❄️ 冬季',
        days: 8,
        description: '天气寒冷，植物生长缓慢',
        growthMultiplier: 0.5,
        pestProbability: 0.05,
        eventProbabilities: {
          [EventType.DROUGHT]: 0.1,
          [EventType.SUNNY_DAY]: 0.2,
          [EventType.BLIGHT]: 0.05
        },
        color: '#2196F3',
        effects: {
          waterRegeneration: 0.8,
          fertilizerEffectiveness: 0.8,
          plantResistance: 0.5
        }
      }
    }

    // 事件配置
    this.eventConfig = {
      [EventType.RAIN]: {
        name: '降雨',
        description: '一场春雨滋润了大地，水资源增加了！',
        icon: '🌧️',
        severity: 'positive',
        execute: (gameState) => {
          const waterGain = Math.floor(Math.random() * 8) + 5
          gameState.resources.water = Math.min(
            gameState.resources.water + waterGain,
            50 // 最大水资源
          )
          return `获得了 ${waterGain} 单位水资源！`
        }
      },
      [EventType.HEAVY_RAIN]: {
        name: '暴雨',
        description: '连续的暴雨导致部分植物受损',
        icon: '⛈️',
        severity: 'mixed',
        execute: (gameState) => {
          const waterGain = Math.floor(Math.random() * 15) + 10
          gameState.resources.water = Math.min(
            gameState.resources.water + waterGain,
            50
          )
          
          // 随机损坏植物
          const damagedPlants = gameState.garden
            .filter(plot => plot.plant && plot.plant.stage < 6)
            .slice(0, Math.floor(Math.random() * 3) + 1)
          
          damagedPlants.forEach(plot => {
            plot.plant.hasDisease = true
          })
          
          return `获得了 ${waterGain} 单位水资源，但 ${damagedPlants.length} 株植物生病了！`
        }
      },
      [EventType.DROUGHT]: {
        name: '干旱',
        description: '持续的干旱导致水资源减少',
        icon: '🌞',
        severity: 'negative',
        execute: (gameState) => {
          const waterLoss = Math.floor(Math.random() * 6) + 2
          gameState.resources.water = Math.max(0, gameState.resources.water - waterLoss)
          
          // 植物缺水
          gameState.garden.forEach(plot => {
            if (plot.plant) {
              plot.plant.watered = false
            }
          })
          
          return `干旱导致失去了 ${waterLoss} 单位水资源！`
        }
      },
      [EventType.SUNNY_DAY]: {
        name: '晴朗天气',
        description: '阳光明媚，植物生长加快',
        icon: '☀️',
        severity: 'positive',
        execute: (gameState) => {
          gameState.garden.forEach(plot => {
            if (plot.plant && plot.plant.stage < 6) {
              plot.plant.growthProgress += 0.1
            }
          })
          return '阳光明媚，所有植物生长进度增加了10%！'
        }
      },
      [EventType.PEST_OUTBREAK]: {
        name: '虫害爆发',
        description: '害虫大量繁殖，危害植物',
        icon: '🐛',
        severity: 'negative',
        execute: (gameState) => {
          const infectedCount = Math.floor(Math.random() * 4) + 1
          const susceptiblePlants = gameState.garden
            .filter(plot => plot.plant && plot.plant.stage < 6)
            .sort(() => 0.5 - Math.random())
            .slice(0, infectedCount)
          
          susceptiblePlants.forEach(plot => {
            plot.plant.hasPest = true
          })
          
          return `虫害爆发！${infectedCount} 株植物受到害虫侵袭！`
        }
      },
      [EventType.BLIGHT]: {
        name: '植物枯萎病',
        description: '枯萎病在花园中传播',
        icon: '🦠',
        severity: 'negative',
        execute: (gameState) => {
          const infectedCount = Math.floor(Math.random() * 3) + 1
          const susceptiblePlants = gameState.garden
            .filter(plot => plot.plant && plot.plant.stage < 6)
            .sort(() => 0.5 - Math.random())
            .slice(0, infectedCount)
          
          susceptiblePlants.forEach(plot => {
            plot.plant.hasDisease = true
          })
          
          return `枯萎病传播！${infectedCount} 株植物患病！`
        }
      }
    }

    // 季节循环顺序
    this.seasonOrder = [
      SeasonType.SPRING,
      SeasonType.SUMMER,
      SeasonType.AUTUMN,
      SeasonType.WINTER
    ]
  }

  /**
   * 初始化季节系统
   * @returns {Object} 初始季节状态
   */
  initializeSeason() {
    return {
      currentSeason: SeasonType.SPRING,
      dayInSeason: 0,
      dayCount: 1
    }
  }

  /**
   * 处理季节变化
   * @param {Object} gameState - 游戏状态
   * @returns {Object|null} 季节变化结果
   */
  processSeasonChange(gameState) {
    const currentSeasonConfig = this.seasonConfig[gameState.currentSeason]
    gameState.dayInSeason++
    gameState.dayCount++

    // 检查是否需要切换季节
    if (gameState.dayInSeason >= currentSeasonConfig.days) {
      const currentIndex = this.seasonOrder.indexOf(gameState.currentSeason)
      const nextIndex = (currentIndex + 1) % this.seasonOrder.length
      const nextSeason = this.seasonOrder[nextIndex]
      
      gameState.currentSeason = nextSeason
      gameState.dayInSeason = 0
      
      return this.getSeasonChangeResult(nextSeason, currentSeasonConfig)
    }

    return null
  }

  /**
   * 获取季节变化结果
   * @param {SeasonType} newSeason - 新季节
   * @param {Object} oldSeasonConfig - 旧季节配置
   * @returns {Object} 季节变化结果
   */
  getSeasonChangeResult(newSeason, oldSeasonConfig) {
    const newSeasonConfig = this.seasonConfig[newSeason]
    
    return {
      changed: true,
      oldSeason: oldSeasonConfig.name,
      newSeason: newSeasonConfig.name,
      newSeasonDisplayName: newSeasonConfig.displayName,
      description: newSeasonConfig.description,
      effects: newSeasonConfig.effects,
      tips: this.getSeasonTips(newSeason)
    }
  }

  /**
   * 获取季节提示
   * @param {SeasonType} season - 季节类型
   * @returns {string[]} 季节提示列表
   */
  getSeasonTips(season) {
    const tips = {
      [SeasonType.SPRING]: [
        '春季植物生长迅速，记得及时浇水施肥',
        '春季降雨较多，水资源会更充足',
        '适合种植新的花卉品种'
      ],
      [SeasonType.SUMMER]: [
        '夏季气温高，植物需水量大',
        '注意防治虫害，夏季虫害发生率较高',
        '晴朗天气多，植物生长速度稳定'
      ],
      [SeasonType.AUTUMN]: [
        '秋季是收获的季节，适合收集种子',
        '肥料效果更佳，可以适当增加施肥',
        '注意观察植物健康状况'
      ],
      [SeasonType.WINTER]: [
        '冬季植物生长缓慢，减少浇水频率',
        '部分耐寒植物仍能生长',
        '利用冬季整理花园，规划下一季种植'
      ]
    }
    
    return tips[season] || []
  }

  /**
   * 触发随机事件
   * @param {Object} gameState - 游戏状态
   * @returns {Object|null} 事件结果
   */
  triggerRandomEvent(gameState) {
    const seasonConfig = this.seasonConfig[gameState.currentSeason]
    const random = Math.random()
    
    let cumulativeProbability = 0
    
    for (const [eventType, probability] of Object.entries(seasonConfig.eventProbabilities)) {
      cumulativeProbability += probability
      if (random <= cumulativeProbability) {
        const event = this.eventConfig[eventType]
        if (event) {
          const resultText = event.execute(gameState)
          return {
            occurred: true,
            type: eventType,
            name: event.name,
            icon: event.icon,
            severity: event.severity,
            description: event.description,
            result: resultText
          }
        }
        break
      }
    }

    // 有一定概率触发特殊事件
    if (random < 0.05) {
      const specialEvents = [EventType.HEAVY_RAIN]
      const randomSpecialEvent = specialEvents[Math.floor(Math.random() * specialEvents.length)]
      const event = this.eventConfig[randomSpecialEvent]
      
      if (event) {
        const resultText = event.execute(gameState)
        return {
          occurred: true,
          type: randomSpecialEvent,
          name: event.name,
          icon: event.icon,
          severity: event.severity,
          description: event.description,
          result: resultText
        }
      }
    }

    return null
  }

  /**
   * 获取季节对植物生长的影响
   * @param {SeasonType} season - 季节类型
   * @returns {Object} 影响因子
   */
  getSeasonEffects(season) {
    return this.seasonConfig[season].effects
  }

  /**
   * 获取季节生长乘数
   * @param {SeasonType} season - 季节类型
   * @returns {number} 生长乘数
   */
  getGrowthMultiplier(season) {
    return this.seasonConfig[season].growthMultiplier
  }

  /**
   * 获取季节虫害概率
   * @param {SeasonType} season - 季节类型
   * @returns {number} 虫害概率
   */
  getPestProbability(season) {
    return this.seasonConfig[season].pestProbability
  }

  /**
   * 获取季节配置
   * @param {SeasonType} season - 季节类型
   * @returns {Object} 季节配置
   */
  getSeasonConfig(season) {
    return this.seasonConfig[season] || this.seasonConfig[SeasonType.SPRING]
  }

  /**
   * 获取当前季节的显示信息
   * @param {SeasonType} season - 季节类型
   * @returns {Object} 显示信息
   */
  getSeasonDisplayInfo(season) {
    const config = this.seasonConfig[season]
    return {
      name: config.name,
      displayName: config.displayName,
      description: config.description,
      color: config.color,
      effects: config.effects
    }
  }

  /**
   * 计算季节进度
   * @param {Object} gameState - 游戏状态
   * @returns {number} 进度百分比
   */
  calculateSeasonProgress(gameState) {
    const seasonConfig = this.seasonConfig[gameState.currentSeason]
    return (gameState.dayInSeason / seasonConfig.days) * 100
  }

  /**
   * 获取季节事件统计
   * @param {Object} gameState - 游戏状态
   * @returns {Object} 事件统计
   */
  getSeasonEventStats(gameState) {
    const seasonConfig = this.seasonConfig[gameState.currentSeason]
    const stats = {
      totalEvents: 0,
      eventTypes: {},
      seasonalEffects: seasonConfig.effects
    }

    // 这里可以添加事件统计逻辑
    return stats
  }
}

export default SeasonSystem
