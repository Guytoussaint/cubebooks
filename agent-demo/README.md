# Travailler avec un agent IA autonome : une journée d'audit sur CubeBooks

**Vidéo (3 min 43 s) :** [demo.mp4](demo.mp4)


https://github.com/user-attachments/assets/d30a9e9c-9569-4ee8-9006-ca7f9a82a271


Le 8 septembre 2026, un agent de codage (Claude Code) a audité CubeBooks, mon application de tenue de livres automatisée, contre le grand livre réel. Cette page résume ce qui s'est passé. Les citations en anglais viennent des messages de commit que l'agent a écrits ce jour-là. Les détails confidentiels sont masqués.

## En bref

| Question | Réponse |
|---|---|
| Comment le travail a commencé | Un mandat : vérifier chaque module contre le grand livre, dans des entreprises d'essai isolées, et corriger ce qui ne tient pas. |
| Ce que l'agent a fait sans nouvelle consigne | Il a remplacé ses requêtes ponctuelles par un script d'intégrité comptable : 15 contrôles en une commande, avec un code d'erreur qui peut bloquer une mise en production. Il a recalculé les anciennes lignes, suspendu un déclencheur qui aurait rejeté les factures déjà payées pendant ce recalcul, et mis par écrit ce que son script ne peut pas voir. |
| Le résultat | 4 793 écritures où les débits égalent les crédits au cent près, et 7 577 documents dont la taxe par ligne égale celle de l'en-tête. |
| Là où ça a mal tourné | L'agent a comptabilisé l'amortissement de septembre le 8 septembre : huit écritures datées dans le futur. |
| Comment c'est détecté | La revue de fin de session l'a fait ressortir. Depuis, un contrôle fait échouer le script dès qu'une écriture est datée dans le futur. |
| Quand j'interviens | Quand la décision ne se défait pas, et dès qu'il s'agit de vraies données ou d'argent. |
| Ce qui reste difficile | Le faux succès (l'écran s'affiche, rien n'est enregistré) et tout ce qu'un script ne voit pas : une transaction jamais saisie, un montant faux mais équilibré. |

## Le code

- [`../src/line-tax.ts`](../src/line-tax.ts) : la répartition de la taxe par ligne, avec ses 14 tests dans [`../test`](../test).
- [`future-dated-check.mjs`](future-dated-check.mjs) : le contrôle ajouté après l'erreur de l'agent. Pour le voir échouer sur le cas réel :

```bash
node agent-demo/future-dated-check.mjs
```

## Texte de la vidéo

- **0:00** Bonjour, je suis Guyverson Vernous. Voici mon meilleur exemple de travail avec un agent autonome : une journée d'audit sur CubeBooks, mon application de tenue de livres automatisée.
- **0:12** Le mandat de départ était simple : vérifier chaque module contre le grand livre réel, dans des entreprises d'essai isolées, et corriger ce qui ne tient pas.
- **0:25** Ce matin-là, une facture fournisseur ne produisait aucune écriture comptable.
- **0:30** Voici ce que l'agent a fait sans que je le demande. Il a constaté que ses vérifications étaient des requêtes ponctuelles, que personne ne reposait deux fois.
- **0:42** Il a donc écrit un script d'intégrité comptable : quinze contrôles, une seule commande, et un code d'erreur qui peut bloquer une mise en production.
- **0:54** À sa première exécution, le script a échoué. Treize documents sur seize avaient une taxe de zéro sur chaque ligne.
- **1:03** La fonction publiée dans ce dépôt venait d'être écrite. Elle répartit la taxe entre les lignes, TPS et TVQ séparées, et place le cent d'arrondi sur la plus grosse ligne.
- **1:17** Le script a montré que les anciennes lignes n'avaient jamais été corrigées. L'agent les a recalculées avec la même règle. Quatorze tests le prouvent.
- **1:28** Deux autres gestes, toujours sans consigne. En recalculant les anciennes lignes, l'agent a vu qu'un déclencheur de la base allait rejeter les factures déjà payées. Il l'a suspendu le temps de l'opération.
- **1:42** Puis il a mis par écrit ce que son propre script ne peut pas voir. Personne ne le lui avait demandé.
- **1:52** Le résultat pour l'utilisateur : 4 793 écritures, débits égaux aux crédits au cent près, et 7 577 documents dont la taxe par ligne égale celle de l'en-tête.
- **2:05** Ses rapports par ligne et par projet disent enfin vrai.
- **2:10** Maintenant, là où ça a mal tourné. Le 8 septembre, l'agent a lancé l'amortissement de septembre. La fin du mois n'était pas arrivée.
- **2:21** Huit écritures datées dans le futur se sont retrouvées dans les livres. La revue de fin de session l'a fait ressortir.
- **2:31** L'agent a reconnu l'erreur par écrit, a annulé les écritures, puis a ajouté un contrôle : une écriture datée dans le futur fait maintenant échouer le script.
- **2:43** Quand est-ce que j'interviens ? Quand la décision ne se défait pas. Vingt périodes étaient fermées sans qu'on sache par qui.
- **2:53** L'agent aurait pu inventer un nom. Il a posé la règle pour l'avenir et m'a laissé la décision.
- **3:02** C'est la limite que je fixe : l'agent travaille dans des comptes d'essai, et tout ce qui touche de vraies données ou de l'argent passe par moi.
- **3:14** Ce qui reste difficile : un agent peut dire « réussi » quand l'écran s'affiche, alors que rien n'est enregistré.
- **3:24** Et le script ne voit pas ce qui manque : une transaction jamais saisie, un montant faux mais équilibré, un loyer classé en assurance. Ce jugement-là reste humain.
- **3:36** Le code et les tests sont dans ce dépôt. Merci de votre temps.
