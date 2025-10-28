/*
import request from 'supertest'
import express, { query } from 'express'
import cors from 'cors'
import bodyParser from 'body-parser'
import { ApolloServer } from '@apollo/server'
import { expressMiddleware } from '@apollo/server/express4'
import nock from 'nock'
import { typeDefs } from '../src/schema'
import { resolvers } from '../src/resolvers'
import { WeatherForecast } from '../src/types'
import { DailyMock } from '../mocks/daily'

async function makeApp() {
    const app = express()
    app.use(cors())
    app.use(bodyParser.json())
    const apollo = new ApolloServer({ typeDefs, resolvers })
    await apollo.start()
    app.use('/graphql', expressMiddleware(apollo))
    return app
}

describe.only('GraphQL API', () => {
    beforeAll(() => {
        // Prevent accidental real HTTP calls, allow localhost for supertest
        nock.disableNetConnect()
        nock.enableNetConnect('127.0.0.1')
        nock.enableNetConnect('localhost')
    })

    beforeEach(() => nock.cleanAll())
    afterAll(() => {
        nock.cleanAll()
        nock.enableNetConnect()
        nock.restore()
    })

    test.only('supports numeric id lookup (server accepts name or id)', async () => {
        const app = await makeApp()

        // Geocoding by id
        nock('https://geocoding-api.open-meteo.com')
        .get('/v1/get')
        .query(true)
        .reply(200, {
            id: 2950159,
            name: 'Berlin',
            latitude: 52.52,
            longitude: 13.41,
            timezone: 'Europe/Berlin',
            country: 'Germany',
            country_code: 'DE'
        })

        // const x: WeatherForecast = {
        //     latitude: 52.52,
        //     longitude: 13.41,
        //     timezone: 'Europe/Berlin',
        //     daily: DailyMock
        // }

        const res = await request(app)
        .post('/graphql')
        .send({ query, variables: { cityName: 'Cape Town', days: 1 } })

        expect(res.status).toBe(200)
        expect(res.body.errors).toBeUndefined()
        expect(res.body.data.weather.timezone).toBe('Europe/Berlin')

        // Make sure all mocks were hit
        expect(nock.isDone()).toBe(true)
    })

        // Forecast
        // nock('https://api.open-meteo.com')
        // .get('/v1/forecast')
        // .query(true)
        // .reply(200, x)

        // const app = await makeApp()

        // // Use cityName to match your current schema
        // const query = `query Weather($cityName: String!, $days: Int) {
        //     weather(cityName: $cityName, days: $days) {
        //         current {
        //         precipitation
        //         temperature
        //         }
        //         daily {
        //         time
        //         temperatureMin
        //         temperatureMax
        //         precipitation
        //         windSpeed
        //         }
        //         timezone
        //     }
        //     }`

        // const res = await request(app)
        // .post('/graphql')
        // .send({ query, variables: { cityName: 'Cape Town', days: 1 } })

        // expect(res.status).toBe(200)
        // expect(res.body.errors).toBeUndefined()
        // expect(res.body.data.weather.timezone).toBe('Europe/Berlin')

        // // Make sure all mocks were hit
        // expect(nock.isDone()).toBe(true)
    // })
// })
})
*/

// tests/api.test.ts
import request from 'supertest'
import express from 'express'
import cors from 'cors'
import bodyParser from 'body-parser'
import { ApolloServer } from '@apollo/server'
import { expressMiddleware } from '@apollo/server/express4'

// Import once to avoid duplicate graphql module instances
import { typeDefs } from '../src/schema'
import { resolvers } from '../src/resolvers'

// Undici mocking (works with global fetch/undici)
import {
  MockAgent,
  setGlobalDispatcher,
  getGlobalDispatcher,
  Agent,
} from 'undici'

let mockAgent: MockAgent
let realDispatcher: Agent

async function makeApp() {
  const app = express()
  app.use(cors())
  app.use(bodyParser.json())

  const apollo = new ApolloServer({ typeDefs, resolvers })
  await apollo.start()

  app.use('/graphql', expressMiddleware(apollo))
  return app
}

describe('GraphQL API', () => {
  beforeAll(() => {
    // Save the real dispatcher and install a MockAgent
    realDispatcher = getGlobalDispatcher() as Agent
    mockAgent = new MockAgent()
    // Block all real network except localhost for supertest
    mockAgent.disableNetConnect()
    mockAgent.enableNetConnect((host) => {
      // allow both localhost and 127.0.0.1 with any port
      return /^localhost(:\d+)?$/.test(host) || /^127\.0\.0\.1(:\d+)?$/.test(host)
    })
    setGlobalDispatcher(mockAgent)
  })

  afterAll(() => {
    // Restore the real dispatcher
    setGlobalDispatcher(realDispatcher)
  })

  test('supports numeric id lookup (server accepts name or id)', async () => {
    const geocodePool = mockAgent.get('https://geocoding-api.open-meteo.com')
    const forecastPool = mockAgent.get('https://api.open-meteo.com')

    // Geocoding by id
    geocodePool
      .intercept({
        path: /\/v1\/get(\?.*)?$/,
        method: 'GET',
      })
      .reply(200, {
        id: 2950159,
        name: 'Berlin',
        latitude: 52.52,
        longitude: 13.41,
        timezone: 'Europe/Berlin',
        country: 'Germany',
        country_code: 'DE',
      })

    // Forecast
    forecastPool
      .intercept({
        path: /\/v1\/forecast(\?.*)?$/,
        method: 'GET',
      })
      .reply(200, {
        latitude: 52.52,
        longitude: 13.41,
        timezone: 'Europe/Berlin',
        daily: {
          time: ['2025-02-01'],
          temperature_2m_max: [5],
          temperature_2m_min: [-1],
          precipitation_sum: [0],
          wind_speed_10m_max: [10],
          weathercode: [1],
        },
      })

    const app = await makeApp()

    const query = `
      query Weather($cityName: String!, $days: Int) {
        weather(cityName: $cityName, days: $days) {
          timezone
        }
      }`

    const res = await request(app)
      .post('/graphql')
      .send({ query, variables: { cityName: '2950159', days: 1 } })

    expect(res.status).toBe(200)
    expect(res.body.errors).toBeUndefined()
    expect(res.body.data.weather.timezone).toBe('Europe/Berlin')
  })

  test('falls back to name-based geocoding when input is not numeric', async () => {
    const geocodePool = mockAgent.get('https://geocoding-api.open-meteo.com')
    const forecastPool = mockAgent.get('https://api.open-meteo.com')

    // Name based geocoding
    geocodePool
      .intercept({
        path: /\/v1\/search(\?.*)?$/,
        method: 'GET',
      })
      .reply(200, {
        results: [
          {
            id: 2950159,
            name: 'Berlin',
            latitude: 52.52,
            longitude: 13.41,
            timezone: 'Europe/Berlin',
            country: 'Germany',
            country_code: 'DE',
            admin1: 'Berlin',
          },
        ],
      })

    // Forecast
    forecastPool
      .intercept({
        path: /\/v1\/forecast(\?.*)?$/,
        method: 'GET',
      })
      .reply(200, {
        latitude: 52.52,
        longitude: 13.41,
        timezone: 'Europe/Berlin',
        daily: {
          time: ['2025-02-01'],
          temperature_2m_max: [6],
          temperature_2m_min: [0],
          precipitation_sum: [1],
          wind_speed_10m_max: [12],
          weathercode: [3],
        },
      })

    const app = await makeApp()

    const query = `
      query Weather($cityName: String!, $days: Int) {
        weather(cityName: $cityName, days: $days) {
          timezone
        }
      }`

    const res = await request(app)
      .post('/graphql')
      .send({ query, variables: { cityName: 'Berlin', days: 1 } })

    expect(res.status).toBe(200)
    expect(res.body.errors).toBeUndefined()
    expect(res.body.data.weather.timezone).toBe('Europe/Berlin')
  })
})
