const { tasks, nextTaskId } = require('../data/store');
const { sendJSON } = require('../lib/http-utils');

const VALID_PRIORITIES = ['low', 'med', 'high'];

function register(router) {
  // GET /api/tasks?done=true&priority=high
  router.get('/api/tasks', (req, res, params, query) => {
    let result = tasks;

    if (query.done !== undefined) {
      const wantDone = query.done === 'true';
      result = result.filter(t => t.done === wantDone);
    }
    if (query.priority) {
      result = result.filter(t => t.priority === query.priority);
    }

    sendJSON(res, 200, { count: result.length, tasks: result });
  });

  router.get('/api/tasks/:id', (req, res, params) => {
    const task = tasks.find(t => t.id === Number(params.id));
    if (!task) return sendJSON(res, 404, { error: `No task with id ${params.id}` });
    sendJSON(res, 200, task);
  });

  router.post('/api/tasks', (req, res) => {
    const { text, priority = 'med' } = req.body;

    if (!text || typeof text !== 'string' || !text.trim()) {
      return sendJSON(res, 400, { error: '"text" is required and must be a non-empty string' });
    }
    if (!VALID_PRIORITIES.includes(priority)) {
      return sendJSON(res, 400, { error: `"priority" must be one of: ${VALID_PRIORITIES.join(', ')}` });
    }

    const task = { id: nextTaskId(), text: text.trim(), priority, done: false };
    tasks.push(task);
    sendJSON(res, 201, task);
  });

  router.patch('/api/tasks/:id', (req, res, params) => {
    const task = tasks.find(t => t.id === Number(params.id));
    if (!task) return sendJSON(res, 404, { error: `No task with id ${params.id}` });

    const { text, priority, done } = req.body;

    if (text !== undefined) {
      if (typeof text !== 'string' || !text.trim()) {
        return sendJSON(res, 400, { error: '"text" must be a non-empty string' });
      }
      task.text = text.trim();
    }
    if (priority !== undefined) {
      if (!VALID_PRIORITIES.includes(priority)) {
        return sendJSON(res, 400, { error: `"priority" must be one of: ${VALID_PRIORITIES.join(', ')}` });
      }
      task.priority = priority;
    }
    if (done !== undefined) {
      if (typeof done !== 'boolean') {
        return sendJSON(res, 400, { error: '"done" must be a boolean' });
      }
      task.done = done;
    }

    sendJSON(res, 200, task);
  });

  router.delete('/api/tasks/:id', (req, res, params) => {
    const index = tasks.findIndex(t => t.id === Number(params.id));
    if (index === -1) return sendJSON(res, 404, { error: `No task with id ${params.id}` });

    const [removed] = tasks.splice(index, 1);
    sendJSON(res, 200, { deleted: removed });
  });
}

module.exports = { register };
