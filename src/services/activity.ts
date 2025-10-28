import { ActivityRanking, ActivityType, DailyForecast, CurrentWeather } from "@app/types"

// Context for ranking calculations
interface RankingContext {
    averageWaveHeight: number
    days?: number // optional window to average across
};

const average = (values: number[]): number => {
    if (values.length === 0) return 0;

    const sum = values.reduce((total, value) => total + value, 0);
    return sum / values.length;
};

// Service to rank activities based on weather conditions
export class ActivityRankingService {
    rankActivities(
        daily: Array<DailyForecast>,
        context: RankingContext = { averageWaveHeight: 0, days: 3 }
    ): ActivityRanking[] {
        const windowDays = Math.max(1, Math.min(context.days ?? 3, daily.length));

        const toWeather = (index: number): CurrentWeather => ({
            time: daily[index].time,
            temperature: daily[index].temperatureMax,
            weatherCode: daily[index].weatherCode,
            windSpeed: daily[index].windSpeed,
            precipitation: daily[index].precipitation,
        });
        const scores = Array.from({ length: windowDays }, (_, dayIndex) => toWeather(dayIndex))
            .map((weatherForDay) => ({
                skiing: this.calculateSkiingScore(weatherForDay),
                surfing: this.calculateSurfingScore(weatherForDay, context.averageWaveHeight),
                indoor: this.calculateIndoorSightseeingScore(weatherForDay),
                outdoor: this.calculateOutdoorSightseeingScore(weatherForDay),
        }));
        const summary = {
            skiing: average(scores.map(scoreByDay => scoreByDay.skiing)),
            surfing: average(scores.map(scoreByDay => scoreByDay.surfing)),
            indoor: average(scores.map(scoreByDay => scoreByDay.indoor)),
            outdoor: average(scores.map(scoreByDay => scoreByDay.outdoor)),
        };
        const entries = [
            { type: ActivityType.SKIING, score: summary.skiing },
            { type: ActivityType.SURFING, score: summary.surfing },
            { type: ActivityType.INDOOR_SIGHTSEEING, score: summary.indoor },
            { type: ActivityType.OUTDOOR_SIGHTSEEING, score: summary.outdoor },
        ];
        return entries
            .sort((left, right) => right.score - left.score)
            .map((entry, index) => ({
                activity: entry.type,
                rank: index + 1,
                score: Math.round(entry.score * 100) / 100,
                reason: this.getActivityReason(entry.type, toWeather(0), context.averageWaveHeight)
            }))
    };

    private calculateSkiingScore(weather: CurrentWeather): number {
        let score = 0;
        if (weather.temperature < -5) score += 90;
        else if (weather.temperature < 0) score += 70;
        else if (weather.temperature < 5) score += 40;
        else score -= 20;

        if ([71, 73, 75, 77, 85, 86].includes(weather.weatherCode)) score += 60;

        if (weather.windSpeed > 5 && weather.windSpeed < 20) score += 20;
        else if (weather.windSpeed >= 20) score -= 10;

        return Math.max(0, Math.min(score, 100));
    };

    private calculateSurfingScore(weather: CurrentWeather, waveHeight: number): number {
        let score = 0;
        if (waveHeight > 2) score += 70;
        else if (waveHeight > 1) score += 40;
        else if (waveHeight > 0.5) score += 20;

        if (weather.windSpeed > 15) score += 30;
        else if (weather.windSpeed > 8) score += 20;

        if (weather.temperature > 15 && weather.temperature < 30) score += 20;

        if ([61, 63, 65, 80, 81, 82].includes(weather.weatherCode)) score -= 15;

        return Math.max(0, Math.min(score, 100));
    };

    private calculateOutdoorSightseeingScore(weather: CurrentWeather): number {
        let score = 0;
        if (weather.temperature > 18 && weather.temperature < 25) score += 50;
        else if (weather.temperature > 12 && weather.temperature < 28) score += 30;

        if ([0, 1].includes(weather.weatherCode)) score += 60;
        else if ([2, 3].includes(weather.weatherCode)) score += 30;

        if (weather.precipitation === 0) score += 40;
        else if (weather.precipitation < 2) score += 10;
        else score -= 20;

        if (weather.windSpeed < 15) score += 20;

        return Math.max(0, Math.min(score, 100));
    };

    private calculateIndoorSightseeingScore(weather: CurrentWeather): number {
        let score = 0;
        if (weather.precipitation > 5) score += 70;
        if ([61, 63, 65, 80, 81, 82].includes(weather.weatherCode)) score += 50;

        if (weather.temperature < 0 || weather.temperature > 30) score += 40;
        if (weather.windSpeed > 25) score += 30;

        const outdoorScore = this.calculateOutdoorSightseeingScore(weather);
        score += Math.max(0, 50 - outdoorScore);

        return Math.max(0, Math.min(score, 100));
    };

    private getActivityReason(activityType: ActivityType, weather: CurrentWeather, waveHeight: number): string {
        const reasons = {
            [ActivityType.SKIING]: this.getSkiingReason(weather),
            [ActivityType.SURFING]: this.getSurfingReason(weather, waveHeight),
            [ActivityType.OUTDOOR_SIGHTSEEING]: this.getOutdoorSightseeingReason(weather),
            [ActivityType.INDOOR_SIGHTSEEING]: this.getIndoorSightseeingReason(weather)
        };
        return reasons[activityType];
    };

    private getSkiingReason(weather: CurrentWeather): string {
        if (weather.temperature < 0) return 'Freezing temperatures ideal for ski conditions';
        if ([71, 73, 75].includes(weather.weatherCode)) return 'Snowfall creating good skiing conditions';
        return 'Moderate conditions suitable for skiing'
    };

    private getSurfingReason(weather: CurrentWeather, waveHeight: number): string {
        if (waveHeight > 2) return 'Excellent wave height for surfing';
        if (weather.windSpeed > 15) return 'Strong winds creating surfable conditions';
        return 'Favorable conditions for surfing';
    };

    private getOutdoorSightseeingReason(weather: CurrentWeather): string {
        if ([0, 1].includes(weather.weatherCode) && weather.precipitation === 0) return 'Clear and dry for outdoor exploration';
        return 'Good conditions for outdoor sightseeing';
    };

    private getIndoorSightseeingReason(weather: CurrentWeather): string {
        if (weather.precipitation > 5) return 'Heavy precipitation makes indoor activities ideal';
        if (weather.temperature < 0 || weather.temperature > 30) return 'Extreme temperatures favor indoor comfort';
        return 'Comfortable conditions for indoor exploration';
    };
}