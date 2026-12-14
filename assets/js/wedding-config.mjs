/** Public wedding-site API settings — safe to commit. */
export const WEDDING_CONFIG = {
  siteOrigin: 'https://ziphowedszizi.vercel.app',
  /** Same-origin on Vercel; local dev can probe then call Supabase directly. */
  rsvpEndpoint: '/api/rsvp',
  functionsOrigin: 'https://nrehqharpjphuwvijket.supabase.co/functions/v1/',
  functionName: 'wedding-rsvp',
  deskPage: 'rsvp-desk.html',
};