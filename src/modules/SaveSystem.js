/**
 * 存档与数据持久化系统模块 - 处理游戏数据的保存、加载和导出
 */
export class SaveSystem {
  constructor() {
    this.saveVersion = '1.0.0'
    this.maxSaveSlots = 5
    this.autoSaveInterval = 300000 // 5分钟自动保存
    this.backupCount = 3
    
    // 存档元数据
    this.saveMetadata = {
      version: this.saveVersion,
      createdAt: Date.now(),
      lastUpdated: Date.now(),
      playTime: 0,
      achievements: [],
      statistics: {}
    }
    
    // 数据验证规则
    this.validationRules = {
      version: (value) => typeof value === 'string' && value.match(/^\d+\.\d+\.\d+$/),
      dayCount: (value) => typeof value === 'number' && value >= 0,
      season: (value) => ['spring', 'summer', 'autumn', 'winter'].includes(value),
      resources: (value) => {
        if (typeof value !== 'object' || value === null) return false
        const validResources = ['water', 'fertilizer', 'pesticide', 'ladybug', 'compost']
        return Object.keys(value).every(key => 
          validResources.includes(key) && typeof value[key] === 'number' && value[key] >= 0
        )
      },
      garden: (value) => {
        if (!Array.isArray(value)) return false
        return value.every(plot => {
          if (typeof plot !== 'object' || plot === null) return false
          if (plot.plant) {
            return this.validatePlant(plot.plant)
          }
          return true
        })
      }
    }
    
    // 自动保存计时器
    this.autoSaveTimer = null
  }

  /**
   * 初始化存档系统
   */
  initialize() {
    this.loadSaveSlots()
    this.startAutoSave()
  }

  /**
   * 创建新存档
   * @param {number} slot - 存档槽位 (0-4)
   * @param {Object} initialState - 初始游戏状态
   * @returns {Object} 存档结果
   */
  createNewSave(slot = 0, initialState = {}) {
    if (slot < 0 || slot >= this.maxSaveSlots) {
      return { success: false, error: '无效的存档槽位' }
    }

    const saveData = {
      metadata: {
        ...this.saveMetadata,
        saveSlot: slot,
        saveName: `存档 ${slot + 1}`,
        createdAt: Date.now(),
        lastUpdated: Date.now(),
        version: this.saveVersion
      },
      gameState: {
        version: this.saveVersion,
        dayCount: 1,
        season: 'spring',
        dayInSeason: 0,
        resources: this.initializeResources(),
        garden: this.initializeGarden(),
        seedInventory: this.initializeSeeds(),
        achievements: {},
        unlockedFeatures: new Set(),
        statistics: this.initializeStatistics(),
        ecologicalBalance: 1.0,
        beneficialInsects: new Map(),
        pedigree: []
      },
      backupHistory: []
    }

    // 合并初始状态
    Object.assign(saveData.gameState, initialState)

    // 验证数据
    const validation = this.validateSaveData(saveData)
    if (!validation.valid) {
      return { success: false, error: '存档数据验证失败', issues: validation.issues }
    }

    // 保存到本地存储
    try {
      localStorage.setItem(`save_slot_${slot}`, JSON.stringify(this.prepareForSerialization(saveData)))
      this.createBackup(slot)
      return { success: true, saveSlot: slot, saveData }
    } catch (error) {
      return { success: false, error: '保存失败', details: error.message }
    }
  }

  /**
   * 加载存档
   * @param {number} slot - 存档槽位
   * @returns {Object} 加载结果
   */
  loadSave(slot = 0) {
    if (slot < 0 || slot >= this.maxSaveSlots) {
      return { success: false, error: '无效的存档槽位' }
    }

    try {
      const savedData = localStorage.getItem(`save_slot_${slot}`)
      if (!savedData) {
        return { success: false, error: '存档不存在' }
      }

      const saveData = JSON.parse(savedData)
      
      // 数据迁移
      const migratedData = this.migrateSaveData(saveData)
      
      // 验证数据
      const validation = this.validateSaveData(migratedData)
      if (!validation.valid) {
        return { success: false, error: '存档数据损坏', issues: validation.issues }
      }

      // 反序列化特殊类型
      const gameState = this.restoreFromSerialization(migratedData.gameState)
      
      return { success: true, saveSlot: slot, gameState, metadata: migratedData.metadata }
    } catch (error) {
      return { success: false, error: '加载失败', details: error.message }
    }
  }

  /**
   * 保存游戏
   * @param {number} slot - 存档槽位
   * @param {Object} gameState - 游戏状态
   * @param {Object} options - 保存选项
   * @returns {Object} 保存结果
   */
  saveGame(slot = 0, gameState, options = {}) {
    if (slot < 0 || slot >= this.maxSaveSlots) {
      return { success: false, error: '无效的存档槽位' }
    }

    try {
      // 创建存档数据
      const saveData = {
        metadata: {
          ...this.saveMetadata,
          saveSlot: slot,
          saveName: options.saveName || `存档 ${slot + 1}`,
          lastUpdated: Date.now(),
          version: this.saveVersion,
          playTime: (gameState.playTime || 0) + (Date.now() - (gameState.sessionStart || Date.now())),
          achievements: options.achievements || [],
          statistics: options.statistics || {}
        },
        gameState: { ...gameState },
        backupHistory: []
      }

      // 添加备份历史
      const existingSave = localStorage.getItem(`save_slot_${slot}`)
      if (existingSave && options.createBackup !== false) {
        const existingData = JSON.parse(existingSave)
        saveData.backupHistory = [
          ...(existingData.backupHistory || []).slice(0, this.backupCount - 1),
          { timestamp: Date.now(), data: existingData.gameState }
        ]
      }

      // 验证数据
      const validation = this.validateSaveData(saveData)
      if (!validation.valid) {
        return { success: false, error: '数据验证失败', issues: validation.issues }
      }

      // 保存到本地存储
      localStorage.setItem(`save_slot_${slot}`, JSON.stringify(this.prepareForSerialization(saveData)))
      
      // 创建备份
      if (options.createBackup !== false) {
        this.createBackup(slot)
      }

      return { success: true, saveSlot: slot, timestamp: Date.now() }
    } catch (error) {
      return { success: false, error: '保存失败', details: error.message }
    }
  }

  /**
   * 导出存档
   * @param {number} slot - 存档槽位
   * @returns {Object} 导出结果
   */
  exportSave(slot = 0) {
    const loadResult = this.loadSave(slot)
    if (!loadResult.success) {
      return loadResult
    }

    try {
      const exportData = {
        type: 'gene_garden_save',
        version: this.saveVersion,
        exportedAt: Date.now(),
        saveSlot: slot,
        metadata: loadResult.metadata,
        gameState: loadResult.gameState
      }

      const jsonString = JSON.stringify(exportData, null, 2)
      const blob = new Blob([jsonString], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      
      return { success: true, data: exportData, url, blob }
    } catch (error) {
      return { success: false, error: '导出失败', details: error.message }
    }
  }

  /**
   * 导入存档
   * @param {File} file - 存档文件
   * @param {number} slot - 目标存档槽位
   * @returns {Promise<Object>} 导入结果
   */
  importSave(file, slot = 0) {
    return new Promise((resolve, reject) => {
      if (slot < 0 || slot >= this.maxSaveSlots) {
        reject({ success: false, error: '无效的存档槽位' })
        return
      }

      if (file.type !== 'application/json' && !file.name.endsWith('.json')) {
        reject({ success: false, error: '无效的文件类型' })
        return
      }

      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const importedData = JSON.parse(e.target.result)
          
          // 验证存档格式
          if (importedData.type !== 'gene_garden_save') {
            reject({ success: false, error: '不是有效的基因花园存档' })
            return
          }

          // 数据迁移
          const migratedData = this.migrateSaveData(importedData)
          
          // 验证数据
          const validation = this.validateSaveData(migratedData)
          if (!validation.valid) {
            reject({ success: false, error: '存档数据损坏', issues: validation.issues })
            return
          }

          // 保存到指定槽位
          const saveResult = this.saveGame(slot, migratedData.gameState, {
            saveName: migratedData.metadata?.saveName || `导入的存档`,
            createBackup: true
          })

          if (saveResult.success) {
            resolve({ success: true, saveSlot: slot, data: migratedData })
          } else {
            reject(saveResult)
          }
        } catch (error) {
          reject({ success: false, error: '导入失败', details: error.message })
        }
      }

      reader.onerror = () => {
        reject({ success: false, error: '文件读取失败' })
      }

      reader.readAsText(file)
    })
  }

  /**
   * 删除存档
   * @param {number} slot - 存档槽位
   * @returns {Object} 删除结果
   */
  deleteSave(slot = 0) {
    if (slot < 0 || slot >= this.maxSaveSlots) {
      return { success: false, error: '无效的存档槽位' }
    }

    try {
      localStorage.removeItem(`save_slot_${slot}`)
      localStorage.removeItem(`save_backup_${slot}`)
      return { success: true, saveSlot: slot }
    } catch (error) {
      return { success: false, error: '删除失败', details: error.message }
    }
  }

  /**
   * 获取存档槽位信息
   * @returns {Object[]} 存档槽位列表
   */
  getSaveSlots() {
    const slots = []
    
    for (let i = 0; i < this.maxSaveSlots; i++) {
      try {
        const savedData = localStorage.getItem(`save_slot_${i}`)
        if (savedData) {
          const data = JSON.parse(savedData)
          slots.push({
            slot: i,
            exists: true,
            name: data.metadata?.saveName || `存档 ${i + 1}`,
            lastUpdated: data.metadata?.lastUpdated || 0,
            playTime: data.metadata?.playTime || 0,
            dayCount: data.gameState?.dayCount || 0,
            version: data.metadata?.version || 'unknown'
          })
        } else {
          slots.push({
            slot: i,
            exists: false,
            name: `空槽位 ${i + 1}`,
            lastUpdated: 0,
            playTime: 0,
            dayCount: 0,
            version: null
          })
        }
      } catch (error) {
        slots.push({
          slot: i,
          exists: false,
          name: `损坏的存档 ${i + 1}`,
          lastUpdated: 0,
          playTime: 0,
          dayCount: 0,
          version: 'corrupted',
          error: error.message
        })
      }
    }
    
    return slots
  }

  /**
   * 验证存档数据
   * @param {Object} saveData - 存档数据
   * @returns {Object} 验证结果
   */
  validateSaveData(saveData) {
    const issues = []
    let valid = true

    // 验证元数据
    if (!saveData.metadata || typeof saveData.metadata !== 'object') {
      issues.push({ field: 'metadata', error: '缺少或无效的元数据' })
      valid = false
    }

    // 验证游戏状态
    const gameState = saveData.gameState
    if (!gameState || typeof gameState !== 'object') {
      issues.push({ field: 'gameState', error: '缺少或无效的游戏状态' })
      valid = false
      return { valid, issues }
    }

    // 应用验证规则
    Object.entries(this.validationRules).forEach(([field, validator]) => {
      if (gameState.hasOwnProperty(field)) {
        if (!validator(gameState[field])) {
          issues.push({ field, error: '数据验证失败' })
          valid = false
        }
      }
    })

    return { valid, issues }
  }

  /**
   * 验证植物数据
   * @param {Object} plant - 植物数据
   * @returns {boolean} 是否有效
   */
  validatePlant(plant) {
    if (typeof plant !== 'object' || plant === null) return false
    if (typeof plant.id !== 'string') return false
    if (typeof plant.gene !== 'string' || plant.gene.length < 2) return false
    if (typeof plant.stage !== 'number' || plant.stage < 0 || plant.stage > 6) return false
    if (typeof plant.color !== 'string' || !plant.color.match(/^#[0-9A-Fa-f]{6}$/)) return false
    
    return true
  }

  /**
   * 数据迁移（处理版本兼容）
   * @param {Object} saveData - 旧版本存档数据
   * @returns {Object} 迁移后的存档数据
   */
  migrateSaveData(saveData) {
    if (!saveData.version) {
      // 从无版本数据迁移
      return this.migrateFromLegacySave(saveData)
    }

    const [major, minor, patch] = saveData.version.split('.').map(Number)
    const target = this.saveVersion.split('.').map(Number)
    
    // 如果版本相同，无需迁移
    if (major === target[0] && minor === target[1] && patch === target[2]) {
      return saveData
    }

    // 版本迁移逻辑
    let migrated = { ...saveData }
    
    // 示例：从1.0.0迁移到1.1.0
    if (major === 1 && minor === 0) {
      migrated = this.migrateTo1_1_0(migrated)
    }
    
    migrated.metadata.version = this.saveVersion
    migrated.gameState.version = this.saveVersion
    
    return migrated
  }

  /**
   * 迁移到版本1.1.0
   * @param {Object} saveData - 旧版本数据
   * @returns {Object} 新版本数据
   */
  migrateTo1_1_0(saveData) {
    // 添加新资源类型
    if (!saveData.gameState.resources.compost) {
      saveData.gameState.resources.compost = 0
    }
    
    // 添加生态平衡
    if (saveData.gameState.ecologicalBalance === undefined) {
      saveData.gameState.ecologicalBalance = 1.0
    }
    
    return saveData
  }

  /**
   * 从旧版本文档迁移
   * @param {Object} legacyData - 旧版本文档
   * @returns {Object} 新版本文档
   */
  migrateFromLegacySave(legacyData) {
    const migrated = {
      metadata: {
        version: this.saveVersion,
        createdAt: legacyData.createdAt || Date.now(),
        lastUpdated: legacyData.lastUpdated || Date.now(),
        playTime: legacyData.playTime || 0
      },
      gameState: {
        version: this.saveVersion,
        dayCount: legacyData.dayCount || 1,
        season: legacyData.season || 'spring',
        resources: legacyData.resources || this.initializeResources(),
        garden: legacyData.garden || this.initializeGarden(),
        seedInventory: legacyData.seedInventory || this.initializeSeeds(),
        achievements: legacyData.achievements || {},
        unlockedFeatures: new Set(legacyData.unlockedFeatures || []),
        statistics: legacyData.statistics || this.initializeStatistics()
      }
    }
    
    return migrated
  }

  /**
   * 准备序列化（转换特殊类型）
   * @param {Object} data - 原始数据
   * @returns {Object} 可序列化数据
   */
  prepareForSerialization(data) {
    const serialized = JSON.parse(JSON.stringify(data))
    
    // 转换Set为数组
    if (serialized.gameState.unlockedFeatures) {
      serialized.gameState.unlockedFeatures = Array.from(serialized.gameState.unlockedFeatures)
    }
    
    // 转换Map为对象
    if (serialized.gameState.beneficialInsects) {
      serialized.gameState.beneficialInsects = Object.fromEntries(serialized.gameState.beneficialInsects)
    }
    
    // 转换Set为数组
    if (serialized.gameState.statistics && serialized.gameState.statistics.uniqueFlowers) {
      serialized.gameState.statistics.uniqueFlowers = Array.from(serialized.gameState.statistics.uniqueFlowers)
    }
    
    return serialized
  }

  /**
   * 从序列化恢复（重建特殊类型）
   * @param {Object} data - 序列化数据
   * @returns {Object} 原始数据
   */
  restoreFromSerialization(data) {
    const restored = { ...data }
    
    // 从数组重建Set
    if (restored.unlockedFeatures) {
      restored.unlockedFeatures = new Set(restored.unlockedFeatures)
    }
    
    // 从对象重建Map
    if (restored.beneficialInsects) {
      restored.beneficialInsects = new Map(Object.entries(restored.beneficialInsects))
    }
    
    // 从数组重建Set
    if (restored.statistics && restored.statistics.uniqueFlowers) {
      restored.statistics.uniqueFlowers = new Set(restored.statistics.uniqueFlowers)
    }
    
    return restored
  }

  /**
   * 创建存档备份
   * @param {number} slot - 存档槽位
   */
  createBackup(slot) {
    try {
      const saveData = localStorage.getItem(`save_slot_${slot}`)
      if (saveData) {
        const backups = JSON.parse(localStorage.getItem(`save_backups_${slot}`) || '[]')
        backups.push({
          timestamp: Date.now(),
          data: JSON.parse(saveData)
        })
        
        // 限制备份数量
        if (backups.length > this.backupCount) {
          backups.shift()
        }
        
        localStorage.setItem(`save_backups_${slot}`, JSON.stringify(backups))
      }
    } catch (error) {
      console.error('创建备份失败:', error)
    }
  }

  /**
   * 恢复备份
   * @param {number} slot - 存档槽位
   * @param {number} backupIndex - 备份索引
   * @returns {Object} 恢复结果
   */
  restoreBackup(slot, backupIndex) {
    try {
      const backups = JSON.parse(localStorage.getItem(`save_backups_${slot}`) || '[]')
      if (backupIndex < 0 || backupIndex >= backups.length) {
        return { success: false, error: '无效的备份索引' }
      }

      const backup = backups[backupIndex]
      localStorage.setItem(`save_slot_${slot}`, JSON.stringify(backup.data))
      
      return { success: true, slot, backupIndex, timestamp: backup.timestamp }
    } catch (error) {
      return { success: false, error: '恢复备份失败', details: error.message }
    }
  }

  /**
   * 获取备份列表
   * @param {number} slot - 存档槽位
   * @returns {Object[]} 备份列表
   */
  getBackups(slot) {
    try {
      const backups = JSON.parse(localStorage.getItem(`save_backups_${slot}`) || '[]')
      return backups.map((backup, index) => ({
        index,
        timestamp: backup.timestamp,
        dayCount: backup.data.gameState?.dayCount || 0,
        playTime: backup.data.metadata?.playTime || 0
      }))
    } catch (error) {
      console.error('获取备份失败:', error)
      return []
    }
  }

  /**
   * 开始自动保存
   */
  startAutoSave() {
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer)
    }
    
    this.autoSaveTimer = setInterval(() => {
      this.autoSave()
    }, this.autoSaveInterval)
  }

  /**
   * 停止自动保存
   */
  stopAutoSave() {
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer)
      this.autoSaveTimer = null
    }
  }

  /**
   * 执行自动保存
   */
  autoSave() {
    // 这里应该从游戏状态管理器获取当前状态
    // 实际实现时需要与游戏主循环集成
    console.log('自动保存...')
  }

  /**
   * 初始化资源
   * @returns {Object} 初始资源
   */
  initializeResources() {
    return {
      water: 20,
      fertilizer: 10,
      pesticide: 5,
      ladybug: 0,
      compost: 15
    }
  }

  /**
   * 初始化花园
   * @returns {Object[]} 初始花园状态
   */
  initializeGarden() {
    return Array(36).fill(null).map(() => ({
      plant: null,
      watered: false,
      fertilized: false,
      hasWeeds: false
    }))
  }

  /**
   * 初始化种子
   * @returns {Object} 初始种子库存
   */
  initializeSeeds() {
    return {
      1: 5, // 红色花
      2: 5, // 黄色花
      3: 5  // 蓝色花
    }
  }

  /**
   * 初始化统计数据
   * @returns {Object} 初始统计数据
   */
  initializeStatistics() {
    return {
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
   * 加载存档槽位
   */
  loadSaveSlots() {
    // 初始化空槽位
    for (let i = 0; i < this.maxSaveSlots; i++) {
      if (!localStorage.getItem(`save_slot_${i}`)) {
        // 创建空存档标记
        localStorage.setItem(`save_slot_${i}`, JSON.stringify({
          metadata: {
            exists: false,
            slot: i,
            name: `空槽位 ${i + 1}`
          }
        }))
      }
    }
  }
}

export default SaveSystem
