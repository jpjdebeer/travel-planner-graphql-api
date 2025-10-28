import * as dotenv from "dotenv";
dotenv.config();

export const forecastEndpoint = process.env.FORECAST_ENDPOINT;
export const geocodeEndpoint = process.env.GEOCODE_ENDPOINT;
export const marineEndpoint = process.env.MARINE_ENDPOINT;
export const port = process.env.PORT || 4000;
