import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';

export interface WeatherInfo {
  temp: number;
  description: string;
  icon: string;
  cityName: string;
}

@Injectable()
export class WeatherService {
  private readonly logger = new Logger(WeatherService.name);

  async getWeatherByCity(city?: string): Promise<WeatherInfo | null> {
    if (!city) return null;
    const apiKey = process.env.OPENWEATHER_API_KEY;
    if (!apiKey) {
      this.logger.warn('OPENWEATHER_API_KEY not set — skipping weather fetch');
      return null;
    }

    try {
      const { data } = await axios.get(
        'https://api.openweathermap.org/data/2.5/weather',
        {
          params: { q: city, appid: apiKey, units: 'metric' },
          timeout: 5000,
        },
      );

      return {
        temp: Math.round(data.main.temp),
        description: data.weather?.[0]?.description ?? '',
        icon: data.weather?.[0]?.icon ?? '',
        cityName: data.name,
      };
    } catch (error) {
      this.logger.error(`Failed to fetch weather for "${city}"`, error as Error);
      return null;
    }
  }
}
