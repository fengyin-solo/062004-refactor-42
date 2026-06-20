// 基因类型定义
export const GeneType = {
  DOMINANT: 'dominant',
  RECESSIVE: 'recessive',
  CODOMINANT: 'codominant'
}

// 花卉颜色基因
export const ColorGene = {
  RED: 'R',
  YELLOW: 'Y',
  BLUE: 'B',
  WHITE: 'W',
  BLACK: 'K',
  PINK: 'P',
  ORANGE: 'O',
  PURPLE: 'V',
  GREEN: 'G',
  RAINBOW: '*'
}

// 生长阶段
export const GrowthStage = {
  SEED: 0,
  GERMINATION: 1,
  SEEDLING: 2,
  MATURITY: 3,
  FLOWERING: 4,
  FRUITING: 5,
  WITHERED: 6
}

// 季节类型
export const SeasonType = {
  SPRING: 'spring',
  SUMMER: 'summer',
  AUTUMN: 'autumn',
  WINTER: 'winter'
}

// 资源类型
export const ResourceType = {
  WATER: 'water',
  FERTILIZER: 'fertilizer',
  PESTICIDE: 'pesticide',
  LADYBUG: 'ladybug',
  COMPOST: 'compost'
}

// 事件类型
export const EventType = {
  RAIN: 'rain',
  DROUGHT: 'drought',
  PEST_OUTBREAK: 'pest_outbreak',
  BLIGHT: 'blight',
  SUNNY_DAY: 'sunny_day'
}

// 成就类型
export const AchievementType = {
  COLOR_MASTER: 'color_master',
  GENE_EXPERT: 'gene_expert',
  SEASONAL_GARDENER: 'seasonal_gardener',
  PEST_CONTROL: 'pest_control',
  HYBRID_SPECIALIST: 'hybrid_specialist'
}

// 类型定义 - 使用JSDoc注释
/**
 * @typedef {Object} Plant
 * @property {string} id
 * @property {number} typeId
 * @property {string} name
 * @property {string} color
 * @property {string} gene
 * @property {string[]} dominantGenes
 * @property {string[]} recessiveGenes
 * @property {GrowthStage} stage
 * @property {string} stageText
 * @property {string} stageIcon
 * @property {number} growthProgress
 * @property {boolean} watered
 * @property {boolean} fertilized
 * @property {boolean} hasPest
 * @property {boolean} hasDisease
 * @property {number} createdAt
 * @property {number} matureAt
 * @property {Plant|null} parent1
 * @property {Plant|null} parent2
 * @property {number} generation
 */

/**
 * @typedef {Object} GardenPlot
 * @property {Plant|null} plant
 * @property {boolean} watered
 * @property {boolean} fertilized
 * @property {boolean} hasWeeds
 */

/**
 * @typedef {Object} Resource
 * @property {ResourceType} type
 * @property {number} amount
 * @property {number} maxAmount
 * @property {number} regenerateRate
 */

/**
 * @typedef {Object} Season
 * @property {SeasonType} type
 * @property {string} name
 * @property {number} days
 * @property {Object.<string, number>} growthMultiplier
 * @property {Object.<string, number>} eventProbabilities
 */

/**
 * @typedef {Object} Achievement
 * @property {string} id
 * @property {AchievementType} type
 * @property {string} name
 * @property {string} description
 * @property {boolean} unlocked
 * @property {number} progress
 * @property {number} required
 * @property {any} reward
 */

/**
 * @typedef {Object} SaveData
 * @property {string} version
 * @property {number} createdAt
 * @property {number} lastUpdated
 * @property {number} dayCount
 * @property {SeasonType} season
 * @property {Object.<ResourceType, number>} resources
 * @property {GardenPlot[]} garden
 * @property {Object.<number, number>} seedInventory
 * @property {Achievement[]} achievements
 * @property {string[]} unlockedFeatures
 * @property {Plant[]} plantPedigree
 */
