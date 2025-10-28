import { gql } from "graphql-tag";

export const typeDefs = gql`
  # A world place returned by Open Meteo geocoding
  type City {
    id: ID!
    name: String!
    country: String!
    countryCode: String!
    latitude: Float!
    longitude: Float!
    timezone: String!
    admin1: String
    # A human friendly label like "City, State, Country"
    label: String!
  }

  # Snapshot of current conditions
  type CurrentWeather {
    time: String!
    temperature: Float!
    weatherCode: Int!
    description: String!
    windSpeed: Float!
    precipitation: Float!
  }

  # Daily time series used by ranking logic
  type DailyForecast {
    time: String!
    temperatureMax: Float!
    temperatureMin: Float!
    weatherCode: Int!
    precipitation: Float!
    windSpeed: Float!
  }

  # Forecast response mapped to our domain
  type WeatherForecast {
    latitude: Float!
    longitude: Float!
    timezone: String!
    current: CurrentWeather!
    daily: [DailyForecast!]!
  }

  enum ActivityType {
    SKIING
    SURFING
    INDOOR_SIGHTSEEING
    OUTDOOR_SIGHTSEEING
  }

  # A ranked activity with a reason string
  type ActivityRanking {
    activity: ActivityType!
    rank: Int!
    score: Float!
    reason: String!
  }

  # Aggregated response useful for clients that need everything at once
  type TravelRecommendation {
    city: City!
    weather: WeatherForecast!
    activities: [ActivityRanking!]!
  }

  type Query {
    # Get city suggestions by name fragment
    suggestCities(query: String!, limit: Int = 10): [City!]!

    # Get forecast for a city by numeric id or name
    weather(cityName: String!, days: Int = 7): WeatherForecast!

    # Rank activities based on the forecast window (default 3 days inside service)
    activityRanking(cityName: String!, days: Int = 7): [ActivityRanking!]!

    # One call that returns city, forecast, and activity ranking
    travelRecommendation(cityName: String!, days: Int = 7): TravelRecommendation!
  }
`;