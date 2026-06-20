<template>
  <div class="season-display" :class="`season-${currentSeason}`">
    <div class="season-header">
      <h2>季节系统</h2>
      <span class="season-icon">{{ seasonIcon(currentSeason) }}</span>
    </div>
    
    <!-- 当前季节信息 -->
    <div class="current-season">
      <div class="season-info">
        <h3>{{ seasonName(currentSeason) }}</h3>
        <p class="season-description">{{ seasonDescription(currentSeason) }}</p>
        <div class="season-progress">
          <div class="progress-text">
            第 {{ dayInSeason }} 天 / 共 {{ daysPerSeason }} 天
          </div>
          <div class="progress-bar">
            <div class="progress-fill" :style="{ width: seasonProgressPercent + '%' }"></div>
          </div>
        </div>
      </div>
      <div class="season-effects">
        <h4>季节效果</h4>
        <ul class="effect-list">
          <li v-for="effect in seasonEffects(currentSeason)" :key="effect.type">
            <span class="effect-icon">{{ effect.icon }}</span>
            <span class="effect-text">{{ effect.text }}</span>
            <span class="effect-value">{{ effect.value }}</span>
          </li>
        </ul>
      </div>
    </div>

    <!-- 季节预测 -->
    <div class="season-forecast">
      <h3>季节预测</h3>
      <div class="forecast-grid">
        <div 
          class="forecast-card" 
          v-for="(season, index) in upcomingSeasons" 
          :key="index"
          :class="{ 'next': index === 0 }"
        >
          <span class="forecast-icon">{{ seasonIcon(season) }}</span>
          <span class="forecast-name">{{ seasonName(season) }}</span>
          <span class="forecast-countdown">
            {{ index === 0 ? '下一个' : '再下一个' }}
          </span>
        </div>
      </div>
    </div>

    <!-- 季节事件 -->
    <div v-if="currentEvents.length > 0" class="season-events">
      <h3>当前事件</h3>
      <div class="event-list">
        <div 
          class="event-card" 
          v-for="event in currentEvents" 
          :key="event.id"
          :class="event.type"
        >
          <span class="event-icon">{{ event.icon }}</span>
          <div class="event-content">
            <h4>{{ event.title }}</h4>
            <p>{{ event.description }}</p>
            <div class="event-meta">
              <span class="event-duration">持续 {{ event.duration }} 天</span>
              <span class="event-remaining">剩余 {{ event.remaining }} 天</span>
            </div>
          </div>
          <button 
            v-if="event.action"
            @click="handleEventAction(event)"
            class="event-action-btn"
          >
            {{ event.action }}
          </button>
        </div>
      </div>
    </div>

    <!-- 每日操作 -->
    <div class="daily-actions">
      <button 
        @click="endDay"
        :disabled="isEndingDay"
        class="end-day-btn"
      >
        {{ isEndingDay ? '结束中...' : '结束一天' }}
      </button>
      <div class="day-info">
        <span class="day-number">第 {{ dayCount }} 天</span>
        <span class="year-info">第 {{ year }} 年</span>
      </div>
    </div>

    <!-- 季节统计 -->
    <div class="season-stats">
      <h3>季节统计</h3>
      <div class="stats-grid">
        <div class="stat-card">
          <span class="stat-icon">📅</span>
          <span class="stat-number">{{ seasonsSurvived }}</span>
          <span class="stat-label">已度过季节</span>
        </div>
        <div class="stat-card">
          <span class="stat-icon">🌱</span>
          <span class="stat-number">{{ plantsThisSeason }}</span>
          <span class="stat-label">本季种植数</span>
        </div>
        <div class="stat-card">
          <span class="stat-icon">🌸</span>
          <span class="stat-number">{{ pollinationsThisSeason }}</span>
          <span class="stat-label">本季授粉数</span>
        </div>
        <div class="stat-card">
          <span class="stat-icon">🎁</span>
          <span class="stat-number">{{ eventsThisSeason }}</span>
          <span class="stat-label">本季事件数</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, inject } from 'vue'

const props = defineProps({
  season: {
    type: String,
    required: true
  },
  dayCount: {
    type: Number,
    required: true
  },
  dayInSeason: {
    type: Number,
    required: true
  },
  daysPerSeason: {
    type: Number,
    default: 10
  },
  currentEvents: {
    type: Array,
    default: () => []
  },
  statistics: {
    type: Object,
    default: () => ({})
  }
})

const emit = defineEmits(['end-day', 'event-action'])

const isEndingDay = ref(false)

// 计算属性
const currentSeason = computed(() => props.season)

const seasonProgressPercent = computed(() => {
  return Math.min(100, (props.dayInSeason / props.daysPerSeason) * 100)
})

const year = computed(() => {
  return Math.floor(props.dayCount / (props.daysPerSeason * 4)) + 1
})

const seasonsSurvived = computed(() => {
  return Math.floor(props.dayCount / props.daysPerSeason)
})

const upcomingSeasons = computed(() => {
  const seasons = ['spring', 'summer', 'autumn', 'winter']
  const currentIndex = seasons.indexOf(currentSeason.value)
  const nextSeasons = []
  
  for (let i = 1; i <= 3; i++) {
    nextSeasons.push(seasons[(currentIndex + i) % 4])
  }
  
  return nextSeasons
})

const plantsThisSeason = computed(() => {
  // 这里应该从统计数据中获取本季种植数
  return props.statistics.plantsThisSeason || 0
})

const pollinationsThisSeason = computed(() => {
  return props.statistics.pollinationsThisSeason || 0
})

const eventsThisSeason = computed(() => {
  return props.statistics.eventsThisSeason || 0
})

// 方法
function seasonName(season) {
  const names = {
    spring: '春季',
    summer: '夏季',
    autumn: '秋季',
    winter: '冬季'
  }
  return names[season] || '未知季节'
}

function seasonIcon(season) {
  const icons = {
    spring: '🌸',
    summer: '☀️',
    autumn: '🍂',
    winter: '❄️'
  }
  return icons[season] || '📅'
}

function seasonDescription(season) {
  const descriptions = {
    spring: '万物复苏的季节，适合种植各种花卉，生长速度加快。',
    summer: '炎热的夏季，耐旱植物生长良好，但需注意浇水。',
    autumn: '收获的季节，结果率提高，适合收集种子。',
    winter: '寒冷的冬季，大部分植物停止生长，需特别照料。'
  }
  return descriptions[season] || '这是一个未知的季节。'
}

function seasonEffects(season) {
  const effects = {
    spring: [
      { type: 'growth', icon: '🌱', text: '生长速度', value: '+20%' },
      { type: 'water', icon: '💧', text: '水消耗', value: '-10%' },
      { type: 'pollination', icon: '🌸', text: '授粉成功率', value: '+15%' }
    ],
    summer: [
      { type: 'growth', icon: '🌱', text: '生长速度', value: '+10%' },
      { type: 'water', icon: '💧', text: '水消耗', value: '+30%' },
      { type: 'pest', icon: '🐛', text: '虫害概率', value: '+25%' }
    ],
    autumn: [
      { type: 'seed', icon: '🌰', text: '结果率', value: '+30%' },
      { type: 'growth', icon: '🌱', text: '生长速度', value: '-10%' },
      { type: 'pollination', icon: '🌸', text: '授粉成功率', value: '+10%' }
    ],
    winter: [
      { type: 'growth', icon: '🌱', text: '生长速度', value: '-50%' },
      { type: 'water', icon: '💧', text: '水消耗', value: '-40%' },
      { type: 'disease', icon: '🦠', text: '病害概率', value: '+20%' }
    ]
  }
  return effects[season] || []
}

async function endDay() {
  isEndingDay.value = true
  emit('end-day')
  
  // 模拟结束一天的处理时间
  setTimeout(() => {
    isEndingDay.value = false
  }, 1500)
}

function handleEventAction(event) {
  emit('event-action', event)
}
</script>

<style scoped>
.season-display {
  padding: 1rem;
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  transition: all 0.3s;
}

.season-spring {
  border-left: 4px solid #2ecc71;
  background: linear-gradient(135deg, #f0fff4, #ffffff);
}

.season-summer {
  border-left: 4px solid #f39c12;
  background: linear-gradient(135deg, #fff9e6, #ffffff);
}

.season-autumn {
  border-left: 4px solid #e67e22;
  background: linear-gradient(135deg, #fff3e6, #ffffff);
}

.season-winter {
  border-left: 4px solid #3498db;
  background: linear-gradient(135deg, #e6f2ff, #ffffff);
}

.season-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.season-header h2 {
  margin: 0;
  color: #2c3e50;
}

.season-icon {
  font-size: 2rem;
}

.current-season {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.season-info h3 {
  margin: 0 0 0.5rem 0;
  font-size: 1.5rem;
  color: #2c3e50;
}

.season-description {
  color: #666;
  line-height: 1.6;
  margin: 0 0 1rem 0;
}

.season-progress {
  margin-top: 1rem;
}

.progress-text {
  color: #666;
  font-size: 0.9rem;
  margin-bottom: 0.5rem;
}

.progress-bar {
  height: 10px;
  background: #e9ecef;
  border-radius: 5px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #3498db;
  transition: width 0.5s ease;
}

.season-effects h4 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
}

.effect-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.effect-list li {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  padding: 0.5rem 0;
  border-bottom: 1px solid #f1f3f4;
}

.effect-list li:last-child {
  border-bottom: none;
}

.effect-icon {
  font-size: 1.2rem;
  width: 30px;
  text-align: center;
}

.effect-text {
  flex: 1;
  color: #666;
  font-size: 0.9rem;
}

.effect-value {
  font-weight: bold;
  color: #2ecc71;
}

.effect-value.negative {
  color: #e74c3c;
}

.season-forecast {
  margin-bottom: 2rem;
}

.season-forecast h3 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
}

.forecast-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
}

.forecast-card {
  background: #f8f9fa;
  padding: 1rem;
  border-radius: 8px;
  text-align: center;
  transition: all 0.3s;
}

.forecast-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(0,0,0,0.1);
}

.forecast-card.next {
  background: rgba(52, 152, 219, 0.1);
  border: 2px solid #3498db;
}

.forecast-icon {
  font-size: 1.5rem;
  display: block;
  margin-bottom: 0.5rem;
}

.forecast-name {
  display: block;
  font-weight: 500;
  color: #2c3e50;
  margin-bottom: 0.3rem;
}

.forecast-countdown {
  display: block;
  font-size: 0.8rem;
  color: #666;
}

.season-events {
  margin-bottom: 2rem;
}

.season-events h3 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
}

.event-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.event-card {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  padding: 1rem;
  background: #f8f9fa;
  border-radius: 8px;
  border-left: 4px solid #3498db;
}

.event-card.good {
  border-left-color: #2ecc71;
  background: #f0fff4;
}

.event-card.bad {
  border-left-color: #e74c3c;
  background: #fdf2f2;
}

.event-card.neutral {
  border-left-color: #f39c12;
  background: #fff9e6;
}

.event-icon {
  font-size: 1.5rem;
  margin-top: 0.2rem;
}

.event-content {
  flex: 1;
}

.event-content h4 {
  margin: 0 0 0.3rem 0;
  color: #2c3e50;
}

.event-content p {
  margin: 0 0 0.5rem 0;
  color: #666;
  font-size: 0.9rem;
  line-height: 1.5;
}

.event-meta {
  display: flex;
  gap: 1rem;
  font-size: 0.8rem;
  color: #666;
}

.event-action-btn {
  background: #3498db;
  color: white;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.9rem;
  white-space: nowrap;
}

.daily-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
  padding: 1rem;
  background: #f8f9fa;
  border-radius: 8px;
}

.end-day-btn {
  background: #2ecc71;
  color: white;
  border: none;
  padding: 0.8rem 1.5rem;
  border-radius: 8px;
  cursor: pointer;
  font-size: 1rem;
  transition: background 0.3s;
}

.end-day-btn:hover:not(:disabled) {
  background: #27ae60;
}

.end-day-btn:disabled {
  background: #bdc3c7;
  cursor: not-allowed;
}

.day-info {
  text-align: right;
}

.day-number {
  display: block;
  font-size: 1.2rem;
  font-weight: bold;
  color: #2c3e50;
}

.year-info {
  display: block;
  font-size: 0.9rem;
  color: #666;
}

.season-stats h3 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 1rem;
}

.stat-card {
  background: #f8f9fa;
  padding: 1.5rem;
  border-radius: 8px;
  text-align: center;
  transition: all 0.3s;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(0,0,0,0.1);
}

.stat-icon {
  font-size: 2rem;
  display: block;
  margin-bottom: 0.5rem;
}

.stat-number {
  display: block;
  font-size: 1.5rem;
  font-weight: bold;
  color: #3498db;
  margin-bottom: 0.3rem;
}

.stat-label {
  display: block;
  color: #666;
  font-size: 0.9rem;
}

@media (max-width: 768px) {
  .current-season {
    grid-template-columns: 1fr;
  }
  
  .forecast-grid {
    grid-template-columns: 1fr;
  }
  
  .daily-actions {
    flex-direction: column;
    gap: 1rem;
  }
  
  .day-info {
    text-align: center;
  }
  
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 480px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }
}
</style>
