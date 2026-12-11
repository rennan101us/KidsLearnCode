// Day / Night Cycle (Brasília Time: 06h-17h Day / 17h01-05h59 Night)

export class DayNightSystem {
  constructor(options = {}) {
    // Timezone: America/Sao_Paulo (Brasília)
    this.timeZone = options.timeZone || 'America/Sao_Paulo';
    this.useSimulatedTime = options.useSimulatedTime || false;
    this.simulatedHour = options.simulatedHour || 10;
    this.simulatedMinute = options.simulatedMinute || 0;

    // Active character context
    this.activeHeroId = options.activeHeroId || 'custom_avatar';

    // Event listeners
    this.listeners = [];
  }

  setHero(heroId) {
    this.activeHeroId = heroId;
    this.notify();
  }

  // Get current Brasília time (or simulated)
  getCurrentTime() {
    if (this.useSimulatedTime) {
      return {
        hours: this.simulatedHour,
        minutes: this.simulatedMinute,
        formatted: `${String(this.simulatedHour).padStart(2, '0')}:${String(this.simulatedMinute).padStart(2, '0')}`
      };
    }

    try {
      const now = new Date();
      const brTimeStr = now.toLocaleTimeString('en-US', { timeZone: this.timeZone, hour12: false, hour: '2-digit', minute: '2-digit' });
      const [h, m] = brTimeStr.split(':').map(Number);
      return {
        hours: h,
        minutes: m,
        formatted: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
      };
    } catch {
      const now = new Date();
      return {
        hours: now.getHours(),
        minutes: now.getMinutes(),
        formatted: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      };
    }
  }

  // Get full Date, Weekday, Time and Period information (Animal Island UI / Animal Crossing in PT-BR)
  getCurrentDateTimeInfo() {
    const timeInfo = this.getCurrentTime();
    let day = 1;
    let month = 1;
    let weekdayStr = 'SEG';
    let fullWeekdayStr = 'Segunda-feira';
    const period = timeInfo.hours >= 12 ? 'PM' : 'AM';
    const hours12 = timeInfo.hours % 12 || 12;

    const weekdays = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
    const weekdaysFull = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

    try {
      const now = new Date();
      const formatter = new Intl.DateTimeFormat('pt-BR', {
        timeZone: this.timeZone,
        day: 'numeric',
        month: 'numeric'
      });
      const parts = formatter.formatToParts(now);
      const dayPart = parts.find(p => p.type === 'day')?.value;
      const monthPart = parts.find(p => p.type === 'month')?.value;

      // Calculate Day of Week in target timezone
      const weekdayFormatter = new Intl.DateTimeFormat('en-US', {
        timeZone: this.timeZone,
        weekday: 'short'
      });
      const enWeekday = weekdayFormatter.format(now).toUpperCase();
      const enMap = { 'SUN': 0, 'MON': 1, 'TUE': 2, 'WED': 3, 'THU': 4, 'FRI': 5, 'SAT': 6 };
      const dayIdx = enMap[enWeekday] !== undefined ? enMap[enWeekday] : now.getDay();

      weekdayStr = weekdays[dayIdx] || 'SEG';
      fullWeekdayStr = weekdaysFull[dayIdx] || 'Segunda-feira';
      day = dayPart ? parseInt(dayPart, 10) : now.getDate();
      month = monthPart ? parseInt(monthPart, 10) : (now.getMonth() + 1);
    } catch {
      const now = new Date();
      day = now.getDate();
      month = now.getMonth() + 1;
      const dayIdx = now.getDay();
      weekdayStr = weekdays[dayIdx] || 'SEG';
      fullWeekdayStr = weekdaysFull[dayIdx] || 'Segunda-feira';
    }

    return {
      ...timeInfo,
      day,
      month,
      dateFormatted: `${day}/${month}`,
      weekday: weekdayStr,
      fullWeekday: fullWeekdayStr,
      period,
      hours12,
      formatted12: `${hours12}:${String(timeInfo.minutes).padStart(2, '0')}`,
      isDay: this.isDay(),
      isNight: this.isNight()
    };
  }

  // Day: 06:00 to 17:00 (Brasília)
  // Night: 17:01 to 05:59 (Brasília)
  isDay() {
    const { hours, minutes } = this.getCurrentTime();
    const totalMinutes = hours * 60 + minutes;
    return totalMinutes >= 6 * 60 && totalMinutes <= 17 * 60;
  }

  isNight() {
    return !this.isDay();
  }

  // Progress through current cycle (0.0 to 1.0) for radial dial positioning
  // 06:00 is 0.0 (Sunrise), 12:00 is 0.25 (Midday), 17:00 is 0.5 (Sunset), 23:30 is 0.75 (Midnight), 05:59 is 1.0
  getCycleProgress() {
    const { hours, minutes } = this.getCurrentTime();
    const totalMinutes = (hours * 60 + minutes);
    // Offset so 06:00 is 0
    let offsetMinutes = totalMinutes - (6 * 60);
    if (offsetMinutes < 0) offsetMinutes += 24 * 60;
    return offsetMinutes / (24 * 60);
  }

  // Get ambient lighting tint based on time of day
  getAmbientLight() {
    const { hours } = this.getCurrentTime();
    if (hours >= 6 && hours < 8) {
      // Dawn (soft warm golden orange)
      return { r: 255, g: 190, b: 130, alpha: 0.15, name: 'Amanhecer' };
    } else if (hours >= 8 && hours < 16) {
      // Broad Daylight (crystal clear)
      return { r: 255, g: 255, b: 255, alpha: 0.0, name: 'Dia' };
    } else if (hours >= 16 && hours <= 17) {
      // Golden Hour / Sunset (warm golden-amber / orange-yellow)
      return { r: 250, g: 170, b: 35, alpha: 0.22, name: 'Entardecer' };
    } else if (hours > 17 && hours < 20) {
      // Dusk / Twilight (deep mystical indigo)
      return { r: 20, g: 25, b: 65, alpha: 0.65, name: 'Crepúsculo' };
    } else {
      // Deep Night (dark midnight atmosphere)
      return { r: 6, g: 10, b: 28, alpha: 0.82, name: 'Noite' };
    }
  }

  // Get dynamic ocean water palette based on the time of day
  getWaterPalette() {
    const { hours } = this.getCurrentTime();
    if (hours >= 6 && hours < 8) {
      // Dawn (warm golden aqua tones)
      return 'dawn-golden';
    } else if (hours >= 8 && hours < 16) {
      // Broad Daylight (crystal clear tropical turquoise / Wind Waker style)
      return 'wind-waker';
    } else if (hours >= 16 && hours <= 17) {
      // Golden Hour / Sunset (fiery warm amber-orange reflection)
      return 'golden-sunset';
    } else if (hours > 17 && hours < 20) {
      // Dusk / Twilight (mystical indigo & lavender bioluminescent crests)
      return 'twilight-indigo';
    } else {
      // Deep Night (dark midnight abyss with glowing cyan crests)
      return 'midnight-deep';
    }
  }

  subscribe(listener) {
    this.listeners.push(listener);
    listener(this);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  notify() {
    this.listeners.forEach(fn => fn(this));
  }
}
