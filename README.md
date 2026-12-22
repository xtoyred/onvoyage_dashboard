# Dashboard de Serge

L’application React utilise Supabase Auth et le schéma `tableau`. Dans Easypanel, choisissez le Dockerfile à la racine et configurez ces trois arguments de construction.

- `SUPABASE_URL` — origine HTTPS du projet Supabase.
- `SUPABASE_CLE_PUBLIQUE` — clé publique publiable uniquement.
- `DASHBOARD_URL` — origine HTTPS du dashboard, sans chemin.

Ces paramètres sont publics dans la page. Ne fournissez aucun secret. Reconstruisez l’image après chaque changement et autorisez le retour à la racine du dashboard dans Supabase Auth.

## Construction et lancement

Exportez les trois variables dans le terminal, puis exécutez les commandes suivantes.

```sh
docker build --build-arg SUPABASE_URL --build-arg SUPABASE_CLE_PUBLIQUE --build-arg DASHBOARD_URL -t dashboard-serge .
docker run --rm -p 127.0.0.1:3000:3000 dashboard-serge
```

Pour un essai Docker local, la seule exception HTTP est `http://localhost:3000`. Dans Easypanel, activez HTTPS et dirigez le domaine vers le port interne 3000. Le contrôle de santé est disponible sur `/sante`.

Pour vérifier les sources, lancez `npm ci`, puis `npm test` et `npm run build -- --cible serveur`.
