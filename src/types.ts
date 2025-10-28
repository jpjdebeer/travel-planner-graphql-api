export interface City {
    id: number
    name: string
    country: string
    country_code: string
    latitude: number
    longitude: number
    timezone: string
    admin1?: string
    population?: number
}

export interface CurrentWeather {
    time: string
    temperature: number
    weatherCode: number
    windSpeed: number
    precipitation: number
}

export interface DailyForecast {
    time: string
    temperatureMax: number
    temperatureMin: number
    weatherCode: number
    precipitation: number
    windSpeed: number
}

export interface WeatherForecast {
    latitude: number
    longitude: number
    timezone: string
    current: CurrentWeather
    daily: Array<DailyForecast>
}

export enum ActivityType {
    SKIING = "SKIING",
    SURFING = "SURFING",
    INDOOR_SIGHTSEEING = "INDOOR_SIGHTSEEING",
    OUTDOOR_SIGHTSEEING = "OUTDOOR_SIGHTSEEING"
}

export interface ActivityRanking {
    activity: ActivityType
    rank: number
    score: number
    reason: string
}

export interface TravelRecommendation {
    city: City
    weather: WeatherForecast
    activities: ActivityRanking[]
}

// GraphQL args helpers
export type SuggestCitiesArgs = { query: string; limit?: number }
export type WeatherArgs = { cityName: string; days?: number }
export type ActivityRankingArgs = { cityName: string; days?: number }