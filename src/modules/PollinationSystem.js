import { ColorGene, GrowthStage } from '../types'

/**
 * 授粉系统模块 - 处理植物杂交和基因重组
 */
export class PollinationSystem {
  constructor(geneSystem) {
    this.geneSystem = geneSystem
    
    // 授粉成功率配置
    this.pollinationSuccessRates = {
      sameSpecies: 0.9,
      crossSpecies: 0.6,
      rareSpecies: 0.3,
      seasonalBonus: {
        spring: 1.2,
        summer: 1.0,
        autumn: 1.1,
        winter: 0.8
      }
    }

    // 基因重组规则
    this.recombinationRules = {
      independentAssortment: true,
      crossingOverChance: 0.3,
      mutationChance: 0.05,
      rareGeneMutationChance: 0.01
    }

    // 特殊杂交组合
    this.specialCrosses = new Map([
      ['RRYY', { result: 'OO', probability: 0.8 }], // 红+黄=橙
      ['RRBB', { result: 'VV', probability: 0.8 }], // 红+蓝=紫
      ['YYBB', { result: 'GG', probability: 0.8 }], // 黄+蓝=绿
      ['RRWW', { result: 'PP', probability: 0.6 }], // 红+白=粉
      ['KKKK', { result: '**', probability: 0.01 }], // 黑+黑=彩虹（极低概率）
      ['WWWW', { result: 'KK', probability: 0.05 }]  // 白+白=黑（低概率）
    ])
  }

  /**
   * 检查两株植物是否可以授粉
   * @param {Plant} plant1 - 第一株植物
   * @param {Plant} plant2 - 第二株植物
   * @param {SeasonType} currentSeason - 当前季节
   * @returns {Object} 检查结果
   */
  canPollinate(plant1, plant2, currentSeason) {
    if (!plant1 || !plant2) {
      return { canPollinate: false, reason: '缺少植物' }
    }

    if (plant1.id === plant2.id) {
      return { canPollinate: false, reason: '不能对同一株植物授粉' }
    }

    if (plant1.stage !== GrowthStage.FLOWERING || plant2.stage !== GrowthStage.FLOWERING) {
      return { canPollinate: false, reason: '植物不在开花阶段' }
    }

    if (plant1.hasPest || plant1.hasDisease || plant2.hasPest || plant2.hasDisease) {
      return { canPollinate: false, reason: '植物不健康' }
    }

    if (!this.arePlantsAdjacent(plant1, plant2)) {
      return { canPollinate: false, reason: '植物不相邻' }
    }

    const successRate = this.calculatePollinationSuccessRate(plant1, plant2, currentSeason)
    
    return {
      canPollinate: true,
      successRate,
      potentialOffspring: this.predictOffspring(plant1, plant2),
      seasonBonus: this.getSeasonBonus(currentSeason)
    }
  }

  /**
   * 检查植物是否相邻
   * @param {Plant} plant1 - 第一株植物
   * @param {Plant} plant2 - 第二株植物
   * @returns {boolean} 是否相邻
   */
  arePlantsAdjacent(plant1, plant2) {
    // 这里需要实现基于花园网格的相邻检查
    // 暂时简化为总是返回true，实际需要根据位置计算
    return true
  }

  /**
   * 计算授粉成功率
   * @param {Plant} plant1 - 第一株植物
   * @param {Plant} plant2 - 第二株植物
   * @param {SeasonType} currentSeason - 当前季节
   * @returns {number} 成功率 (0-1)
   */
  calculatePollinationSuccessRate(plant1, plant2, currentSeason) {
    let baseRate = 0.7
    
    // 检查是否为同一品种
    if (plant1.typeId === plant2.typeId) {
      baseRate = this.pollinationSuccessRates.sameSpecies
    } else if (this.isRareSpecies(plant1) || this.isRareSpecies(plant2)) {
      baseRate = this.pollinationSuccessRates.rareSpecies
    } else {
      baseRate = this.pollinationSuccessRates.crossSpecies
    }
    
    // 季节加成
    const seasonBonus = this.getSeasonBonus(currentSeason)
    baseRate *= seasonBonus
    
    // 健康状况加成
    const healthBonus = this.calculateHealthBonus(plant1, plant2)
    baseRate *= healthBonus
    
    // 基因兼容性加成
    const compatibilityBonus = this.calculateCompatibilityBonus(plant1, plant2)
    baseRate *= compatibilityBonus
    
    return Math.min(1.0, Math.max(0.1, baseRate))
  }

  /**
   * 获取季节加成
   * @param {SeasonType} currentSeason - 当前季节
   * @returns {number} 季节加成倍数
   */
  getSeasonBonus(currentSeason) {
    const seasonMap = {
      spring: this.pollinationSuccessRates.seasonalBonus.spring,
      summer: this.pollinationSuccessRates.seasonalBonus.summer,
      autumn: this.pollinationSuccessRates.seasonalBonus.autumn,
      winter: this.pollinationSuccessRates.seasonalBonus.winter
    }
    return seasonMap[currentSeason] || 1.0
  }

  /**
   * 计算健康加成
   * @param {Plant} plant1 - 第一株植物
   * @param {Plant} plant2 - 第二株植物
   * @returns {number} 健康加成倍数
   */
  calculateHealthBonus(plant1, plant2) {
    let bonus = 1.0
    
    if (plant1.watered && plant2.watered) bonus += 0.1
    if (plant1.fertilized && plant2.fertilized) bonus += 0.1
    
    return bonus
  }

  /**
   * 计算基因兼容性加成
   * @param {Plant} plant1 - 第一株植物
   * @param {Plant} plant2 - 第二株植物
   * @returns {number} 兼容性加成倍数
   */
  calculateCompatibilityBonus(plant1, plant2) {
    const genes1 = new Set(plant1.gene.split(''))
    const genes2 = new Set(plant2.gene.split(''))
    
    const commonGenes = [...genes1].filter(gene => genes2.has(gene))
    const compatibility = commonGenes.length / Math.max(genes1.size, genes2.size)
    
    return 0.8 + (compatibility * 0.4) // 0.8-1.2倍
  }

  /**
   * 执行授粉
   * @param {Plant} plant1 - 第一株植物（母本）
   * @param {Plant} plant2 - 第二株植物（父本）
   * @param {SeasonType} currentSeason - 当前季节
   * @returns {Object} 授粉结果
   */
  pollinate(plant1, plant2, currentSeason) {
    const pollinationCheck = this.canPollinate(plant1, plant2, currentSeason)
    
    if (!pollinationCheck.canPollinate) {
      return {
        success: false,
        reason: pollinationCheck.reason,
        seed: null
      }
    }

    // 尝试授粉
    const random = Math.random()
    if (random > pollinationCheck.successRate) {
      return {
        success: false,
        reason: '授粉失败',
        seed: null,
        successRate: pollinationCheck.successRate
      }
    }

    // 生成种子
    const seed = this.generateSeed(plant1, plant2, currentSeason)
    
    // 标记植物为已授粉
    plant1.pollinated = true
    plant2.pollinated = true
    
    // 进入结籽阶段
    if (plant1.stage === GrowthStage.FLOWERING) {
      plant1.stage = GrowthStage.FRUITING
    }
    if (plant2.stage === GrowthStage.FLOWERING) {
      plant2.stage = GrowthStage.FRUITING
    }

    return {
      success: true,
      seed,
      successRate: pollinationCheck.successRate,
      parent1: plant1,
      parent2: plant2
    }
  }

  /**
   * 生成种子
   * @param {Plant} parent1 - 母本植物
   * @param {Plant} parent2 - 父本植物
   * @param {SeasonType} currentSeason - 当前季节
   * @returns {Object} 种子对象
   */
  generateSeed(parent1, parent2, currentSeason) {
    // 检查特殊杂交组合
    const specialResult = this.checkSpecialCross(parent1.gene, parent2.gene)
    if (specialResult) {
      return specialResult
    }

    // 执行基因重组
    const childGene = this.performGeneRecombination(parent1.gene, parent2.gene)
    
    // 应用随机突变
    const finalGene = this.applyRandomMutations(childGene, parent1, parent2)
    
    // 确定种子属性
    const color = this.geneSystem.determinePhenotype(finalGene)
    const seedType = this.determineSeedType(finalGene)
    
    return {
      gene: finalGene,
      color,
      typeId: seedType,
      parent1Id: parent1.id,
      parent2Id: parent2.id,
      generation: Math.max(parent1.generation || 0, parent2.generation || 0) + 1,
      createdSeason: currentSeason,
      isRare: this.isRareGene(finalGene),
      mutation: finalGene !== childGene
    }
  }

  /**
   * 检查特殊杂交组合
   * @param {string} gene1 - 第一株植物基因
   * @param {string} gene2 - 第二株植物基因
   * @returns {Object|null} 特殊杂交结果
   */
  checkSpecialCross(gene1, gene2) {
    const combo1 = gene1 + gene2
    const combo2 = gene2 + gene1
    
    if (this.specialCrosses.has(combo1)) {
      const special = this.specialCrosses.get(combo1)
      if (Math.random() < special.probability) {
        return {
          gene: special.result,
          color: this.geneSystem.determinePhenotype(special.result),
          typeId: this.determineSeedType(special.result),
          isSpecial: true,
          specialType: combo1
        }
      }
    }
    
    if (this.specialCrosses.has(combo2)) {
      const special = this.specialCrosses.get(combo2)
      if (Math.random() < special.probability) {
        return {
          gene: special.result,
          color: this.geneSystem.determinePhenotype(special.result),
          typeId: this.determineSeedType(special.result),
          isSpecial: true,
          specialType: combo2
        }
      }
    }
    
    return null
  }

  /**
   * 执行基因重组
   * @param {string} parent1Gene - 母本基因
   * @param {string} parent2Gene - 父本基因
   * @returns {string} 子基因
   */
  performGeneRecombination(parent1Gene, parent2Gene) {
    // 应用孟德尔遗传定律
    const alleles1 = parent1Gene.split('')
    const alleles2 = parent2Gene.split('')
    
    // 独立分配
    if (this.recombinationRules.independentAssortment) {
      const allele1 = alleles1[Math.floor(Math.random() * alleles1.length)]
      const allele2 = alleles2[Math.floor(Math.random() * alleles2.length)]
      
      // 交叉互换
      if (Math.random() < this.recombinationRules.crossingOverChance) {
        return [allele1, allele2].sort().join('')
      }
      
      return allele1 + allele2
    }
    
    // 简单混合
    const combined = parent1Gene + parent2Gene
    const uniqueGenes = [...new Set(combined.split(''))].sort()
    return uniqueGenes.slice(0, 2).join('')
  }

  /**
   * 应用随机突变
   * @param {string} gene - 原始基因
   * @param {Plant} parent1 - 母本植物
   * @param {Plant} parent2 - 父本植物
   * @returns {string} 突变后的基因
   */
  applyRandomMutations(gene, parent1, parent2) {
    // 基础突变
    if (Math.random() < this.recombinationRules.mutationChance) {
      const genes = gene.split('')
      const mutationPoint = Math.floor(Math.random() * genes.length)
      const possibleMutations = ['R', 'Y', 'B', 'W']
      
      // 从父母基因中选择可能的突变
      const parentGenes = new Set(parent1.gene + parent2.gene)
      if (parentGenes.size > 0) {
        possibleMutations.push(...Array.from(parentGenes))
      }
      
      genes[mutationPoint] = possibleMutations[Math.floor(Math.random() * possibleMutations.length)]
      return genes.join('')
    }
    
    // 稀有基因突变
    if (Math.random() < this.recombinationRules.rareGeneMutationChance) {
      const rareGenes = ['K', '*']
      const rareGene = rareGenes[Math.floor(Math.random() * rareGenes.length)]
      
      // 有50%概率替换现有基因，50%概率添加（如果有空间）
      if (gene.length < 4 && Math.random() > 0.5) {
        return gene + rareGene
      } else {
        const genes = gene.split('')
        genes[Math.floor(Math.random() * genes.length)] = rareGene
        return genes.join('')
      }
    }
    
    return gene
  }

  /**
   * 确定种子类型
   * @param {string} gene - 基因
   * @returns {number} 种子类型ID
   */
  determineSeedType(gene) {
    // 简化的类型确定逻辑
    if (gene.includes('*')) return 9 // 彩虹花
    if (gene.includes('K') && this.isHomozygous(gene)) return 7 // 黑色花
    if (gene.includes('P')) return 6 // 粉色花
    if (gene.includes('O')) return 4 // 橙色花
    if (gene.includes('V')) return 5 // 紫色花
    if (gene.includes('G')) return 6 // 绿色花
    if (gene.includes('R') && !gene.includes('Y') && !gene.includes('B')) return 1 // 红色花
    if (gene.includes('Y') && !gene.includes('R') && !gene.includes('B')) return 2 // 黄色花
    if (gene.includes('B') && !gene.includes('R') && !gene.includes('Y')) return 3 // 蓝色花
    if (gene.includes('W')) return 8 // 白色花
    
    return 1 // 默认红色花
  }

  /**
   * 预测后代
   * @param {Plant} plant1 - 第一株植物
   * @param {Plant} plant2 - 第二株植物
   * @returns {Object} 预测结果
   */
  predictOffspring(plant1, plant2) {
    return this.geneSystem.predictOffspring(plant1, plant2)
  }

  /**
   * 检查是否为稀有物种
   * @param {Plant} plant - 植物对象
   * @returns {boolean} 是否为稀有物种
   */
  isRareSpecies(plant) {
    return plant.gene.includes('K') || plant.gene.includes('*')
  }

  /**
   * 检查是否为稀有基因
   * @param {string} gene - 基因
   * @returns {boolean} 是否为稀有基因
   */
  isRareGene(gene) {
    return gene.includes('K') || gene.includes('*')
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
   * 获取相邻植物
   * @param {GardenPlot[]} garden - 花园状态
   * @param {number} plotIndex - 当前地块索引
   * @returns {Plant[]} 相邻植物列表
   */
  getAdjacentPlants(garden, plotIndex) {
    const adjacentPlants = []
    const gridSize = 6 // 6x6网格
    
    // 计算相邻位置
    const x = plotIndex % gridSize
    const y = Math.floor(plotIndex / gridSize)
    
    const directions = [
      { dx: -1, dy: 0 }, // 左
      { dx: 1, dy: 0 },  // 右
      { dx: 0, dy: -1 }, // 上
      { dx: 0, dy: 1 }   // 下
    ]
    
    directions.forEach(dir => {
      const newX = x + dir.dx
      const newY = y + dir.dy
      
      if (newX >= 0 && newX < gridSize && newY >= 0 && newY < gridSize) {
        const adjacentIndex = newY * gridSize + newX
        const adjacentPlot = garden[adjacentIndex]
        
        if (adjacentPlot && adjacentPlot.plant && adjacentPlot.plant.stage === GrowthStage.FLOWERING) {
          adjacentPlants.push(adjacentPlot.plant)
        }
      }
    })
    
    return adjacentPlants
  }

  /**
   * 获取授粉统计信息
   * @param {GardenPlot[]} garden - 花园状态
   * @returns {Object} 统计信息
   */
  getPollinationStats(garden) {
    const floweringPlants = garden.filter(plot => plot.plant && plot.plant.stage === GrowthStage.FLOWERING)
    const pollinatedPlants = garden.filter(plot => plot.plant && plot.plant.pollinated)
    
    const potentialPairs = []
    
    // 计算可能的授粉对
    for (let i = 0; i < floweringPlants.length; i++) {
      for (let j = i + 1; j < floweringPlants.length; j++) {
        const plant1 = floweringPlants[i].plant
        const plant2 = floweringPlants[j].plant
        const check = this.canPollinate(plant1, plant2, 'spring') // 假设春季
        
        if (check.canPollinate) {
          potentialPairs.push({
            plant1,
            plant2,
            successRate: check.successRate
          })
        }
      }
    }
    
    return {
      floweringCount: floweringPlants.length,
      pollinatedCount: pollinatedPlants.length,
      potentialPairs: potentialPairs.length,
      avgSuccessRate: potentialPairs.length > 0 
        ? potentialPairs.reduce((sum, pair) => sum + pair.successRate, 0) / potentialPairs.length
        : 0
    }
  }
}

export default PollinationSystem
