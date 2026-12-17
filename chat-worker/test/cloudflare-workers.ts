/** Sustituto de `cloudflare:workers` para los tests */
export class DurableObject {
  constructor(
    protected ctx: unknown,
    protected env: unknown,
  ) {}
}
