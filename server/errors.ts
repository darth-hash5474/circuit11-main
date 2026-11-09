/** Something the person can fix. The message is safe to show them; anything else becomes a plain 500. */
export class UserError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = 'UserError';
    this.status = status;
  }
}
