// A small, dependency-free router.
// Supports static segments and :params, e.g. '/api/tasks/:id'

class Router {
  constructor() {
    this.routes = []; // { method, segments, handler }
  }

  _register(method, path, handler) {
    const segments = path.split('/').filter(Boolean);
    this.routes.push({ method, segments, handler });
  }

  get(path, handler) { this._register('GET', path, handler); }
  post(path, handler) { this._register('POST', path, handler); }
  put(path, handler) { this._register('PUT', path, handler); }
  patch(path, handler) { this._register('PATCH', path, handler); }
  delete(path, handler) { this._register('DELETE', path, handler); }

  // Returns { handler, params } or null if nothing matches
  match(method, pathname) {
    const requestSegments = pathname.split('/').filter(Boolean);

    for (const route of this.routes) {
      if (route.method !== method) continue;
      if (route.segments.length !== requestSegments.length) continue;

      const params = {};
      let matched = true;

      for (let i = 0; i < route.segments.length; i++) {
        const routeSeg = route.segments[i];
        const reqSeg = requestSegments[i];

        if (routeSeg.startsWith(':')) {
          params[routeSeg.slice(1)] = decodeURIComponent(reqSeg);
        } else if (routeSeg !== reqSeg) {
          matched = false;
          break;
        }
      }

      if (matched) return { handler: route.handler, params };
    }

    return null;
  }

  // Is there ANY route registered for this path, regardless of method?
  // Used to distinguish 404 (no such resource) from 405 (wrong method).
  pathExists(pathname) {
    const requestSegments = pathname.split('/').filter(Boolean);
    return this.routes.some(route => {
      if (route.segments.length !== requestSegments.length) return false;
      return route.segments.every((seg, i) =>
        seg.startsWith(':') || seg === requestSegments[i]
      );
    });
  }

  allowedMethods(pathname) {
    const requestSegments = pathname.split('/').filter(Boolean);
    return this.routes
      .filter(route => {
        if (route.segments.length !== requestSegments.length) return false;
        return route.segments.every((seg, i) =>
          seg.startsWith(':') || seg === requestSegments[i]
        );
      })
      .map(route => route.method);
  }
}

module.exports = Router;
