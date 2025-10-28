import { ActivityRankingService } from '../src/services/activity';
import { DailyForecast } from '../src/types';
import {DailyMock} from '../mocks/daily';

const service = new ActivityRankingService();

describe('ActivityRankingService', () => {
    // Tests for ActivityRankingService
    test('ranks outdoor high on mild clear days', () => {
        const results = service.rankActivities(DailyMock, { averageWaveHeight: 0, days: 3 })
        const top = results[0].activity
        expect(top === 'OUTDOOR_SIGHTSEEING' || top === 'INDOOR_SIGHTSEEING').toBeTruthy()
    })

    // Tests for surfing activity ranking
    test('surfing improves with higher waves', () => {
        const low = service.rankActivities(DailyMock, { averageWaveHeight: 0.3, days: 3 })
        const high = service.rankActivities(DailyMock, { averageWaveHeight: 2.2, days: 3 })
        const surfLow = low.find(r => r.activity === 'SURFING')!.score
        const surfHigh = high.find(r => r.activity === 'SURFING')!.score
        expect(surfHigh).toBeGreaterThan(surfLow)
    })
});