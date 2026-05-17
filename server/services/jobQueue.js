/**
 * Background Job System Architecture
 * Modular service layer designed to be swapped for BullMQ/Redis later.
 * Currently uses in-process execution with setTimeout-based scheduling.
 */

class JobQueue {
  constructor(name) {
    this.name = name;
    this.handlers = new Map();
    this.processing = false;
    this.queue = [];
    this.completed = 0;
    this.failed = 0;
  }

  /**
   * Register a job handler.
   * @param {string} jobType
   * @param {Function} handler - async (data) => result
   */
  register(jobType, handler) {
    this.handlers.set(jobType, handler);
  }

  /**
   * Add a job to the queue.
   * @param {string} jobType
   * @param {Object} data
   * @param {Object} options - { delay, priority }
   */
  async add(jobType, data = {}, options = {}) {
    const job = {
      id: `${this.name}:${Date.now()}:${Math.random().toString(36).substr(2, 6)}`,
      type: jobType,
      data,
      priority: options.priority || 0,
      createdAt: new Date(),
      delay: options.delay || 0,
    };

    if (job.delay > 0) {
      setTimeout(() => this._process(job), job.delay);
    } else {
      this.queue.push(job);
      this.queue.sort((a, b) => b.priority - a.priority);
      this._drain();
    }

    return job.id;
  }

  async _drain() {
    if (this.processing) return;
    this.processing = true;

    while (this.queue.length > 0) {
      const job = this.queue.shift();
      await this._process(job);
    }

    this.processing = false;
  }

  async _process(job) {
    const handler = this.handlers.get(job.type);
    if (!handler) {
      console.warn(`[JobQueue:${this.name}] No handler for job type: ${job.type}`);
      this.failed++;
      return;
    }

    try {
      await handler(job.data);
      this.completed++;
    } catch (err) {
      console.error(`[JobQueue:${this.name}] Job ${job.type} failed:`, err.message);
      this.failed++;
    }
  }

  stats() {
    return {
      name: this.name,
      pending: this.queue.length,
      completed: this.completed,
      failed: this.failed,
      handlers: Array.from(this.handlers.keys()),
    };
  }
}

// Pre-configured queues
const notificationQueue = new JobQueue('notifications');
const analyticsQueue = new JobQueue('analytics');
const escalationQueue = new JobQueue('escalation');
const reportQueue = new JobQueue('reports');

module.exports = {
  JobQueue,
  notificationQueue,
  analyticsQueue,
  escalationQueue,
  reportQueue,
};
