import { isAdminOpen } from '../../lib/admin_gate.js'

function requireAdminOpen(controller: Controller): void {
  if (!isAdminOpen(controller.c.env)) {
    throw new RouteNotFound()
  }
}

export class AdminController extends ApplicationController {
  static before: Before = [[requireAdminOpen]]
}
