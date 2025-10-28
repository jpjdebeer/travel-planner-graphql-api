import request from 'supertest'
import express from 'express'
import cors from 'cors'
import bodyParser from 'body-parser'
import { ApolloServer } from '@apollo/server'
import { expressMiddleware } from '@apollo/server/express4'
import nock from 'nock'
import { typeDefs } from '../src/schema'
import { resolvers } from '../src/resolvers'

async function makeApp() {
    const app = express()
    app.use(cors())
    app.use(bodyParser.json())
    const apollo = new ApolloServer({ typeDefs, resolvers })
    await apollo.start()
    app.use('/graphql', expressMiddleware(apollo))
    return app
}

describe('API smoke', () => {
    beforeEach(() => nock.cleanAll())
    afterAll(() => nock.restore())

    it('suggestCities works', async () => {
        nock('https://geocoding-api.open-meteo.com')
            .get('/v1/search')
            .query(true)
            .reply(200, { results: [{ id: 1, name: 'Paris', country: 'France', country_code: 'FR', latitude: 48.85, longitude: 2.35, timezone: 'Europe/Paris', admin1: 'Ile-de-France' }] })

        const app = await makeApp()
        const res = await request(app).post('/graphql').send({ query: '{ suggestCities(query: "Paris") { id name countryCode label } }' })
        expect(res.status).toBe(200)
        expect(res.body.data.suggestCities[0].name).toBe('Paris')
    })
})