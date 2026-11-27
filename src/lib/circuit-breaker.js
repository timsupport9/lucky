'use strict';

class CircuitBreaker {
  constructor({ failureThreshold = 5, resetTimeoutMs = 30000 } = {}) {
    this.failureThreshold = failureThreshold;
    this.resetTimeoutMs = resetTimeoutMs;
    this.failures = 0;
    this.state = 'CLOSED'; // CLOSED | OPEN | HALF_OPEN
    this.nextAttemptAt = 0;
  }

  async execute(fn) {
    const now = Date.now();
    if (this.state === 'OPEN') {
      if (now < this.nextAttemptAt) {
        const err = new Error('Circuit breaker is OPEN');
        err.code = 'CIRCUIT_OPEN';
        err.statusCode = 503;
        throw err;
      }
      this.state = 'HALF_OPEN';
    }

    try {
      const res = await fn();
      this.failures = 0;
      this.state = 'CLOSED';
      return res;
    } catch (err) {
      this.failures += 1;
      if (this.failures >= this.failureThreshold) {
        this.state = 'OPEN';
        this.nextAttemptAt = Date.now() + this.resetTimeoutMs;
      }
      throw err;
    }
  }
}

module.exports = { CircuitBreaker };
