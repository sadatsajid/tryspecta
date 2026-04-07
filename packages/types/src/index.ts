export interface HealthResponse {
  ok: true;
  service: 'api' | 'worker' | 'web';
}
