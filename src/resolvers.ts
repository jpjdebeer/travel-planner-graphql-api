import { City, ActivityRanking, ActivityRankingArgs, SuggestCitiesArgs, WeatherArgs } from "@app/types";
import { OpenMeteoAPI } from "@data-sources/openMeteo";
import { ActivityRankingService } from "@services/activity";

const openMeteoAPI = new OpenMeteoAPI();
const activityRankingService = new ActivityRankingService();

// Simple in memory cache for city lookups
const cityCache = new Map<string, City>();
// Helper to find city by ID or name, with caching
async function findCityOrThrow(cityIdOrName: string): Promise<City> {
    const cacheKey = cityIdOrName.trim();
    const cached = cityCache.get(cacheKey);
    if (cached) return cached;

    const looksNumeric = /^[0-9]+$/.test(cacheKey);
    if (looksNumeric) {
        const byId = await openMeteoAPI.getCityById(cacheKey);
        if (byId) {
            cityCache.set(cacheKey, byId);
            return byId;
        }
    };

    const [firstMatch] = await openMeteoAPI.geocodeSuggest(cacheKey, 1);
    if (!firstMatch) throw new Error(`City "${cityIdOrName}" not found`);

    cityCache.set(cacheKey, firstMatch);
    return firstMatch;
};

// GraphQL Resolvers
export const resolvers = {
    City: {
        label: (city: City): string => {
            const parts = [city.name, city.admin1, city.country].filter(Boolean);
            return parts.join(", ");
        },
        countryCode: (city: City) => city.country_code
    },

    CurrentWeather: {
        description: (current: any) => openMeteoAPI.getWeatherDescription(current.weatherCode)
    },

    Query: {
        suggestCities: async (
            _parent: unknown,
            { query, limit = 10 }: SuggestCitiesArgs
        ): Promise<City[]> => {
            return openMeteoAPI.geocodeSuggest(query, limit);
        },

        weather: async (
            _parent: unknown,
            { cityName, days = 7 }: WeatherArgs
        ) => {
            const city = await findCityOrThrow(cityName);
            return openMeteoAPI.getForecast(city, days);
        },

        activityRanking: async (
            _parent: unknown,
            { cityName, days = 7 }: ActivityRankingArgs
        ): Promise<ActivityRanking[]> => {
            const city = await findCityOrThrow(cityName);
            const [forecast, averageWaveHeight] = await Promise.all([
                openMeteoAPI.getForecast(city, days),
                openMeteoAPI.getAverageWaveHeight(city.latitude, city.longitude)
            ]);

            return activityRankingService.rankActivities(forecast.daily, { averageWaveHeight, days });
        },

        travelRecommendation: async (
            _parent: unknown,
            { cityName, days = 7 }: { cityName: string; days?: number }
        ) => {
            try{
                const city = await findCityOrThrow(cityName);
                const [forecast, averageWaveHeight] = await Promise.all([
                    openMeteoAPI.getForecast(city, days),
                    openMeteoAPI.getAverageWaveHeight(city.latitude, city.longitude)
                ]);
                const activities = activityRankingService.rankActivities(forecast.daily, { averageWaveHeight, days });

                return { city, weather: forecast, activities };
            }
            catch(error){
                console.error("Error in travelRecommendation:", error);
                throw error;
            }
        }
    }
};