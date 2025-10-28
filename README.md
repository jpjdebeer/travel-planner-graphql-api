# Travel Planning GraphQL API
A scalable, maintainable GraphQL API for travel planning, built with Node.js, TypeScript, and Apollo Server. Provides intelligent city suggestions, weather forecasts, and activity rankings based on real-time data from Open Meteo APIs.

## Objective
Design and implement a GraphQL API that supports:
- Dynamic city suggestions based on partial or complete user input
- Weather forecasts for selected cities using the Open Meteo API
- Intelligent activity rankings based on weather conditions:
- Skiing
- Surfing
- Indoor sightseeing
- Outdoor sightseeing

## Architecture overview
```
src/
├─ types.ts # Domain models and TypeScript interfaces
├─ schema.ts # GraphQL type definitions 
├─ resolvers.ts # Resolver orchestration and mapping
├─ data-sources/
│  └─ openmeteo.ts  # Open Meteo API integrations
└─ services/
   └─ activity.ts # Activity scoring and ranking logic
```
### Key technical choices
**GraphQL schema design**
- Clear, self-documenting types with precise field definitions
- Combined `travelRecommendation` query for efficient data fetching
- Enum types for activity categories ensuring type safety
- Extensible design for future feature additions

**Separation of concerns**
- Data layer: `OpenMeteoAPI` handles all external API communication
- Business Logic:  `ActivityRankingService` encapsulates scoring algorithms
- Presentation layer: Resolvers orchestrate data flow and transform responses
- Full TypeScript with strict typing

**Scalability considerations**
- In memory cache for city lookups (simple Map) to reduce geocoding calls
- Parallel API calls for weather and marine data
- Configurable limits and time windows
- Stateless service suitable for horizontal scaling

## Quick start

### Prerequisites
- Node.js 18+
- npm

### Install and run
```bash
# Install dependencies
npm install

# Production build and run
npm run build && npm run start
```
GraphQL endpoint: `http://localhost:4000/graphql`

## API usage examples

### City suggestions
```graphql
query {
    suggestCities(query: "Cape Town", limit: 5) {
        id
        label
        country
        latitude
        longitude
    }
}
```

### Complete travel planning
```graphql
query TravelRecommendation($cityName: String!) {
  travelRecommendation(cityName: $cityName) {
    activities {
      activity
      rank
      reason
      score
    }
    city {
      name
      country
      countryCode
      id
      label
      latitude
      longitude
      timezone
    }
    weather {
      current {
        description
        precipitation
        temperature
        time
      }
      daily {
        precipitation
        temperatureMax
        temperatureMin
        time
        weatherCode
        windSpeed
      }
      latitude
      longitude
      timezone
    }
  }
}
```

### Individual components
```graphql
# Weather forecast only by numeric id
query {
    weather(cityName: "Cape Town", days: 3) {
        current { temperature description }
        daily { time temperatureMax precipitation }
    }
}

# Activity rankings only by name
query {
    activityRanking(cityName: "Cape Town", days: 3) {
        activity
        rank
        score
        reason
    }
}
```

## Activity ranking algorithm

**Factors considered**
Skiing
- Temperature scoring (colder = better)
- Snow conditions (weather codes 71-86)
- Wind speed optimization

Surfing
- Wave height data from marine API
- Wind speed (stronger = better)
- Temperature comfort range
- Precipitation avoidance

Outdoor Sightseeing
- Temperature comfort (18-25°C ideal)
- Clear weather conditions
- Low precipitation
- Moderate winds

Indoor Sightseeing
- Inverse correlation with outdoor conditions
- Heavy precipitation preference
- Extreme temperature conditions

**Multi day averaging**
Scores are averaged across a configurable window. By default the service uses 3 days, but the window respects the `days` argument you pass to the query.

## Technical implementation

**Data sources**
- Geocoding API: City search and metadata
- Weather API: Current and forecast data
- Marine API: Wave height for surfing accuracy

**Caching strategy**
- In-memory LRU cache for city lookups
- Reduces redundant geocoding API calls

**Error handling**
- Comprehensive error boundaries
- Graceful degradation for optional marine data
- User-friendly error messages

## Configuration

Environment variables:
- `PORT` server port, defaults to 4000

Build and runtime:
- NodeNext ESM with explicit .js extensions
- Rebuild required after source changes

## Tests

Run the tests:
```bash
npm test
```
Test Coverage:
- Unit tests for ranking algorithms
- Integration tests with stubbed APIs

## Omissions and trade offs
- In-Memory Caching: Chosen over Redis for simplicity; not suitable for distributed deployment
- Basic Error Handling: Production would need retry logic and circuit breakers
- No Authentication: Focused on core business logic
- Limited Test Coverage: Example tests provided; comprehensive suite needed for production

## Future improvements
**Immediate**
- Redis integration for distributed caching
- Broader tests for services and resolvers
- Input validation with custom GraphQL scalars
- Rate limiting implementation
  
**Short term**
- Monitoring & observability (logging, metrics, health checks)
- Environment-based configuration management
- Containerization with Docker

**Long term**
- User preferences to personalize rankings
- Historical weather pattern integration
- Multi-source weather data aggregation
- Advanced caching strategies
- GraphQL subscriptions for real-time updates

## Use of AI tools

**AI assistance**
- Initial scoring algorithms and rating logic for activities
- Helped to speed up testing development
- Documentation structure

**Human judgment**
- Refined scoring algorithms based on meteorological accuracy
- Endpoint corrections and API alignment
- Robust error handling and fallback strategies
- Performance optimizations and caching decisions
- Testing strategy and maintainability focus