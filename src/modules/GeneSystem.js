import { ColorGene, GeneType } from '../types'

/**
 * 基因系统模块 - 处理花卉基因的遗传、表达和杂交
 */
export class GeneSystem {
  constructor() {
    // 基因表达规则
    this.geneRules = {
      [ColorGene.RED]: { type: GeneType.DOMINANT, expresses: '#ff4444' },
      [ColorGene.YELLOW]: { type: GeneType.DOMINANT, expresses: '#ffdd44' },
      [ColorGene.BLUE]: { type: GeneType.DOMINANT, expresses: '#4488ff' },
      [ColorGene.WHITE]: { type: GeneType.RECESSIVE, expresses: '#ffffff' },
      [ColorGene.BLACK]: { type: GeneType.RECESSIVE, expresses: '#222222' },
      [ColorGene.PINK]: { type: GeneType.CODOMINANT, expresses: '#ff88aa' },
      [ColorGene.ORANGE]: { type: GeneType.CODOMINANT, expresses: '#ff8844' },
      [ColorGene.PURPLE]: { type: GeneType.CODOMINANT, expresses: '#aa44ff' },
      [ColorGene.GREEN]: { type: GeneType.CODOMINANT, expresses: '#44dd44' },
      [ColorGene.RAINBOW]: { type: GeneType.DOMINANT, expresses: '#ff8844' }
    }
    
    // 颜色混合规则
    this.colorMixingRules = {
      [ColorGene.RED + ColorGene.YELLOW]: ColorGene.ORANGE,
      [ColorGene.RED + ColorGene.BLUE]: ColorGene.PURPLE,
      [ColorGene.YELLOW + ColorGene.BLUE]: ColorGene.GREEN,
      [ColorGene.RED + ColorGene.WHITE]: ColorGene.PINK,
      [ColorGene.BLACK + ColorGene.WHITE]: ColorGene.GRAY || ColorGene.WHITE
    }
  }

  /**
   * 解析基因型
   * @param {string} genotype - 基因型字符串（如'RR', 'Rr', 'RY'）
   * @returns {Object} 解析结果
   */
  parseGenotype(genotype) {
    const genes = genotype.split('')
    const dominant = []
    const recessive = []
    
    genes.forEach(gene => {
      const geneInfo = this.geneRules[gene]
      if (geneInfo) {
        if (geneInfo.type === GeneType.DOMINANT || geneInfo.type === GeneType.CODOMINANT) {
          dominant.push(gene)
        } else {
          recessive.push(gene)
        }
      }
    })
    
    return { dominant, recessive, all: genes }
  }

  /**
   * 确定表现型（颜色）
   * @param {string} genotype - 基因型
   * @returns {string} 颜色值
   */
  determinePhenotype(genotype) {
    const parsed = this.parseGenotype(genotype)
    const uniqueGenes = [...new Set(parsed.all)]
    
    // 特殊混合规则
    if (uniqueGenes.length === 2) {
      const combo1 = uniqueGenes.join('')
      const combo2 = uniqueGenes.reverse().join('')
      
      if (this.colorMixingRules[combo1]) {
        const mixedGene = this.colorMixingRules[combo1]
        return this.geneRules[mixedGene].expresses
      }
      if (this.colorMixingRules[combo2]) {
        const mixedGene = this.colorMixingRules[combo2]
        return this.geneRules[mixedGene].expresses
      }
    }
    
    // 显性基因优先表达
    if (parsed.dominant.length > 0) {
      const expressedGene = parsed.dominant[0]
      return this.geneRules[expressedGene].expresses
    }
    
    // 隐性基因表达
    if (parsed.recessive.length > 0) {
      const expressedGene = parsed.recessive[0]
      return this.geneRules[expressedGene].expresses
    }
    
    // 默认颜色
    return '#cccccc'
  }

  /**
   * 基因杂交
   * @param {string} parent1Gene - 父本基因型
   * @param {string} parent2Gene - 母本基因型
   * @returns {Object} 杂交结果
   */
  crossGenes(parent1Gene, parent2Gene) {
    const parent1Alleles = parent1Gene.split('')
    const parent2Alleles = parent2Gene.split('')
    
    // 孟德尔遗传算法
    const possibleCombinations = []
    
    // 生成所有可能的组合
    for (const allele1 of parent1Alleles) {
      for (const allele2 of parent2Alleles) {
        // 确保显性基因在前
        const gene1Info = this.geneRules[allele1] || { type: GeneType.RECESSIVE }
        const gene2Info = this.geneRules[allele2] || { type: GeneType.RECESSIVE }
        
        let combined
        if (gene1Info.type === GeneType.DOMINANT && gene2Info.type === GeneType.RECESSIVE) {
          combined = allele1 + allele2
        } else if (gene2Info.type === GeneType.DOMINANT && gene1Info.type === GeneType.RECESSIVE) {
          combined = allele2 + allele1
        } else {
          // 按字母顺序排序确保一致性
          combined = [allele1, allele2].sort().join('')
        }
        
        possibleCombinations.push(combined)
      }
    }
    
    // 去重
    const uniqueCombinations = [...new Set(possibleCombinations)]
    
    // 计算每种组合的概率
    const probabilities = uniqueCombinations.map(gene => ({
      gene,
      probability: this.calculateProbability(gene, parent1Gene, parent2Gene),
      color: this.determinePhenotype(gene)
    }))
    
    return {
      possibleOffspring: probabilities,
      dominantOutcomes: probabilities.filter(p => 
        this.parseGenotype(p.gene).dominant.length > 0
      ),
      recessiveOutcomes: probabilities.filter(p => 
        this.parseGenotype(p.gene).dominant.length === 0
      )
    }
  }

  /**
   * 计算特定基因型出现的概率
   * @param {string} childGene - 子基因型
   * @param {string} parent1Gene - 父本基因型
   * @param {string} parent2Gene - 母本基因型
   * @returns {number} 概率值 (0-1)
   */
  calculateProbability(childGene, parent1Gene, parent2Gene) {
    const parent1Alleles = parent1Gene.split('')
    const parent2Alleles = parent2Gene.split('')
    
    const childAlleles = childGene.split('')
    
    // 计算从父本获得每个等位基因的概率
    const probFromParent1 = parent1Alleles.includes(childAlleles[0]) ? 
      (parent1Alleles.filter(a => a === childAlleles[0]).length / parent1Alleles.length) : 0
    
    const probFromParent2 = parent2Alleles.includes(childAlleles[1]) ? 
      (parent2Alleles.filter(a => a === childAlleles[1]).length / parent2Alleles.length) : 0
    
    // 考虑反向组合
    const probFromParent1Reverse = parent1Alleles.includes(childAlleles[1]) ? 
      (parent1Alleles.filter(a => a === childAlleles[1]).length / parent1Alleles.length) : 0
    
    const probFromParent2Reverse = parent2Alleles.includes(childAlleles[0]) ? 
      (parent2Alleles.filter(a => a === childAlleles[0]).length / parent2Alleles.length) : 0
    
    return probFromParent1 * probFromParent2 + probFromParent1Reverse * probFromParent2Reverse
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
   * 检查是否为杂合子
   * @param {string} genotype - 基因型
   * @returns {boolean} 是否为杂合子
   */
  isHeterozygous(genotype) {
    const genes = genotype.split('')
    const uniqueGenes = new Set(genes)
    return uniqueGenes.size > 1
  }

  /**
   * 获取基因名称
   * @param {string} gene - 基因代码
   * @returns {string} 基因名称
   */
  getGeneName(gene) {
    const names = {
      [ColorGene.RED]: '红色',
      [ColorGene.YELLOW]: '黄色',
      [ColorGene.BLUE]: '蓝色',
      [ColorGene.WHITE]: '白色',
      [ColorGene.BLACK]: '黑色',
      [ColorGene.PINK]: '粉色',
      [ColorGene.ORANGE]: '橙色',
      [ColorGene.PURPLE]: '紫色',
      [ColorGene.GREEN]: '绿色',
      [ColorGene.RAINBOW]: '彩虹色'
    }
    return names[gene] || '未知'
  }

  /**
   * 分析谱系基因
   * @param {Plant} plant - 植物对象
   * @returns {Object} 谱系分析结果
   */
  analyzePedigree(plant) {
    const analysis = {
      generations: [],
      dominantTraits: new Set(),
      recessiveTraits: new Set(),
      rareGenes: []
    }

    const traverseAncestry = (currentPlant, generation = 0) => {
      if (!currentPlant) return
      
      const parsed = this.parseGenotype(currentPlant.gene)
      parsed.dominant.forEach(gene => analysis.dominantTraits.add(gene))
      parsed.recessive.forEach(gene => analysis.recessiveTraits.add(gene))
      
      // 检查稀有基因
      if (currentPlant.gene.includes(ColorGene.RAINBOW) || 
          currentPlant.gene.includes(ColorGene.BLACK) && this.isHomozygous(currentPlant.gene)) {
        analysis.rareGenes.push({
          gene: currentPlant.gene,
          generation,
          plant: currentPlant
        })
      }

      analysis.generations[generation] = analysis.generations[generation] || []
      analysis.generations[generation].push(currentPlant)
      
      traverseAncestry(currentPlant.parent1, generation + 1)
      traverseAncestry(currentPlant.parent2, generation + 1)
    }

    traverseAncestry(plant)
    
    return {
      ...analysis,
      dominantTraits: Array.from(analysis.dominantTraits),
      recessiveTraits: Array.from(analysis.recessiveTraits),
      generationCount: analysis.generations.length
    }
  }

  /**
   * 预测后代性状
   * @param {Plant} parent1 - 父本植物
   * @param {Plant} parent2 - 母本植物
   * @returns {Object} 预测结果
   */
  predictOffspring(parent1, parent2) {
    const crossResult = this.crossGenes(parent1.gene, parent2.gene)
    
    return {
      possibleColors: crossResult.possibleOffspring.map(o => ({
        color: o.color,
        gene: o.gene,
        probability: o.probability,
        isDominant: this.parseGenotype(o.gene).dominant.length > 0
      })),
      statistics: {
        dominantProbability: crossResult.dominantOutcomes.reduce((sum, o) => sum + o.probability, 0),
        recessiveProbability: crossResult.recessiveOutcomes.reduce((sum, o) => sum + o.probability, 0),
        uniqueGeneCount: crossResult.possibleOffspring.length
      },
      bestOdds: crossResult.possibleOffspring.reduce((best, current) => 
        current.probability > best.probability ? current : best
      )
    }
  }
}

export default GeneSystem
