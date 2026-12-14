export function deskPasswordOk(password: unknown) {
  const expected = Deno.env.get('RSVP_DESK_PASSWORD') || '1993zl';
  return typeof password === 'string' && password === expected;
}