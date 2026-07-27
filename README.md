# Focus — Matrice di Eisenhower

Web app personale desktop-first per raccogliere task in una inbox e distribuirli nella matrice di Eisenhower.

## Funzionalità

- Inbox laterale con inserimento rapido del solo titolo.
- Quattro quadranti con drag-and-drop e riordino manuale.
- Ordinamento temporaneo per scadenza.
- Editor con data, ora opzionale e un tag.
- Task completati barrati fino alla mezzanotte.
- Archivio consultabile con ricerca, filtri e ripristino.
- Sincronizzazione Supabase con RLS per utente.
- Archiviazione automatica a mezzanotte `Europe/Rome`, inclusa l’ora legale.

## Avvio locale

```bash
npm install
npm run dev
```

Le variabili del progetto Supabase sono già presenti in `.env.local`, che è escluso da Git. Per configurare un altro ambiente, copiare `.env.example`.

## Account personale

Il progetto hosted è **Eisenhower Focus** (`lwqivwjpgnxgswjijhjb`).

1. Aprire [Authentication → Users](https://supabase.com/dashboard/project/lwqivwjpgnxgswjijhjb/auth/users).
2. Creare manualmente l’utente personale con email e password.
3. In [Authentication → Sign In / Providers](https://supabase.com/dashboard/project/lwqivwjpgnxgswjijhjb/auth/providers), disabilitare `Allow new users to sign up`.

L’app non espone alcuna schermata di registrazione. La chiave presente nel frontend è una chiave pubblicabile; l’accesso ai dati è protetto da RLS.

## Database

La migrazione principale si trova in `supabase/migrations`. Crea:

- tabella `public.tasks`;
- enum dei quadranti e dei motivi di archiviazione;
- policy RLS e grant minimi;
- RPC atomiche `reorder_tasks` e `restore_task`;
- indici per matrice, scadenze e archivio;
- funzione privata di archiviazione;
- job Supabase Cron alle 22:00 e 23:00 UTC con controllo della mezzanotte italiana.

## Verifiche

```bash
npm run typecheck
npm test
npm run build
npm audit
```

I test SQL riproducibili sono in `supabase/tests/tasks.sql` e vengono eseguiti dentro una transazione con rollback.
