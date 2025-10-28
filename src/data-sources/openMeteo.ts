import { City, WeatherForecast, CurrentWeather, DailyForecast } from '@app/types'
import { forecastEndpoint, geocodeEndpoint, marineEndpoint } from '@app/env';

export class OpenMeteoAPI {
    // Fetch city suggestions based on a query string
    async geocodeSuggest(query: string, limit = 10): Promise<City[]> {
        if (!query || query.trim().length < 2) {
            throw new Error('Query must be at least 2 characters long');
        };

        const url = new URL(`${geocodeEndpoint}/search`);
        url.searchParams.set('name', query);
        url.searchParams.set('count', String(limit));
        url.searchParams.set('language', 'en');
        url.searchParams.set('format', 'json');

        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch city suggestions');

        const data = await response.json();
        const results: any[] = data.results ?? [];

        return results.map((city: any, index: number) => ({
            id: city.id ?? index,
            name: city.name,
            country: city.country,
            country_code: city.country_code,
            latitude: city.latitude,
            longitude: city.longitude,
            timezone: city.timezone,
            admin1: city.admin1
        }))
    };

    // Fetch detailed city information by its unique ID
    async getCityById(id: number | string): Promise<City | null> {
        const url = new URL(`${geocodeEndpoint}/get`);
        url.searchParams.set('id', String(id));

        const response = await fetch(url);
        if (!response.ok) return null;

        const data = await response.json();
        if (!data?.id) return null;

        return {
            id: data.id,
            name: data.name,
            country: data.country,
            country_code: data.country_code,
            latitude: data.latitude,
            longitude: data.longitude,
            timezone: data.timezone,
            admin1: data.admin1
        };
    };

    // Fetch weather forecast for a given city and number of days
    async getForecast(city: City, days = 7): Promise<WeatherForecast> {
        const url = new URL(`${forecastEndpoint}/forecast`);
        url.searchParams.set('latitude', String(city.latitude));
        url.searchParams.set('longitude', String(city.longitude));
        url.searchParams.set('timezone', city.timezone || 'auto');
        url.searchParams.set('current_weather', 'true');
        url.searchParams.set('forecast_days', String(days));
        url.searchParams.set(
            'daily',
            [
                'weathercode',
                'temperature_2m_max',
                'temperature_2m_min',
                'precipitation_sum',
                'wind_speed_10m_max'
            ].join(',')
        );

        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch weather forecast');
        const data = await response.json();
        return this.transformWeatherData(data);
    };

    // Fetch average wave height for marine activities
    async getAverageWaveHeight(latitude: number, longitude: number): Promise<number> {
        try {
            const url = new URL(`${marineEndpoint}/marine`);
            url.searchParams.set('latitude', String(latitude));
            url.searchParams.set('longitude', String(longitude));
            url.searchParams.set('hourly', 'wave_height');
            url.searchParams.set('length_hour', '72');

            const response = await fetch(url);
            if (!response.ok) return 0;

            const data = await response.json();
            const heights: number[] = data?.hourly?.wave_height ?? [];
            if (!heights.length) return 0;

            const sum = heights.reduce((total, h) => total + h, 0);
            return sum / heights.length;
        } catch {
            return 0;
        }
    }

    // Get human-readable weather description from weather code
    getWeatherDescription(weatherCode: number): string {
        const weatherCodes: Record<number, string> = {
            0: 'Clear sky',
            1: 'Mainly clear',
            2: 'Partly cloudy',
            3: 'Overcast',
            45: 'Fog',
            48: 'Depositing rime fog',
            51: 'Light drizzle',
            53: 'Moderate drizzle',
            55: 'Dense drizzle',
            61: 'Slight rain',
            63: 'Moderate rain',
            65: 'Heavy rain',
            80: 'Slight rain showers',
            81: 'Moderate rain showers',
            82: 'Violent rain showers',
            71: 'Slight snow fall',
            73: 'Moderate snow fall',
            75: 'Heavy snow fall',
            77: 'Snow grains',
            85: 'Slight snow showers',
            86: 'Heavy snow showers',
            95: 'Thunderstorm',
            96: 'Thunderstorm with slight hail',
            99: 'Thunderstorm with heavy hail'
        }
        return weatherCodes[weatherCode] || 'Unknown';
    };

    // Transform raw weather data into WeatherForecast structure
    private transformWeatherData(data: 
        { 
            current_weather: { 
                time: any; temperature: any; weathercode: any; windspeed: any; }; daily: DailyInput; latitude: any; longitude: any; timezone: any; }): WeatherForecast {
        const current: CurrentWeather = {
            time: data.current_weather?.time,
            temperature: data.current_weather?.temperature,
            weatherCode: data.current_weather?.weathercode,
            windSpeed: data.current_weather?.windspeed,
            precipitation: data.daily?.precipitation_sum?.[0] ?? 0
        };

        const daily: DailyForecast[] = this.transformDailyData(data.daily);

        return {
            latitude: data.latitude,
            longitude: data.longitude,
            timezone: data.timezone,
            current,
            daily
        };
    }

    private transformDailyData(src: DailyInput): DailyForecast[] {
        const len = src.time.length;

        // Basic sanity check so indices line up
        const equal = [
            src.weathercode.length,
            src.temperature_2m_max.length,
            src.temperature_2m_min.length,
            src.precipitation_sum.length,
            src.wind_speed_10m_max.length,
        ].every((n) => n === len);

        if (!equal) {
            throw new Error("Daily arrays are not the same length");
        }

        const dailyData =  src?.time?.map((t, i) => ({
            time: t,
            temperatureMax: src?.temperature_2m_max[i] ?? "",
            temperatureMin: src?.temperature_2m_min[i] ?? "",
            weatherCode: src?.weathercode[i] ?? "",
            precipitation: src?.precipitation_sum[i] ?? "",
            windSpeed: src?.wind_speed_10m_max[i] ?? "",
        }));

        return dailyData;
    }
}