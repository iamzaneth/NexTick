import { Injectable } from '@nestjs/common';
import { readTelemetry } from './infrastructure/telemetry/pipeline-telemetry';
import { DatabaseService } from './infrastructure/database/database.service';
import { KafkaService } from './infrastructure/kafka/kafka.service';

@Injectable()
export class AppService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly kafkaService: KafkaService,
  ) {}

  getHello(): string {
    return 'Hello World!';
  }

  async getPipeline() {
    const services = await readTelemetry();
    return {
      ...this.getHealth(),
      topics: this.kafkaService.getTraffic(),
      services,
    };
  }

  getHealth() {
    const dependencies = {
      questdb: this.databaseService.isAvailable(),
      kafka: this.kafkaService.isAvailable(),
    };

    return {
      status: Object.values(dependencies).every(Boolean) ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      dependencies,
    };
  }
}
