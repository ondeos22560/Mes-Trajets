# Mes Trajets · Android et PC
## Premier essai sur PC
Ouvrir docs/index.html. Les six tracés simulés permettent de tester sans utiliser d’informations personnelles. Pour publier sur GitHub Pages et activer le compte commun, voir README.md. La version web seule ne peut pas garantir le suivi avec Waze.

## Obtenir l’APK de test sur GitHub
1. Décompresser le ZIP. Mettre les fichiers et dossiers à la racine du dépôt, y compris .github/workflows/android.yml et android/gradle/wrapper/gradle-wrapper.jar. GitHub Desktop permet d’envoyer toute l’arborescence. Ne pas déposer seulement le ZIP.
2. Pour le compte commun, renseigner config.js et suivre le guide avant de compiler. Sans configuration, chaque appareil conserve ses propres données.
3. Dans GitHub, ouvrir Actions, puis APK Android de test, Run workflow. Sélectionner la branche principale et lancer. Le processus de compilation est fourni sans avoir été exécuté sur GitHub.
4. Si le processus réussit, ouvrir son résultat puis Artifacts et télécharger Mes-Trajets-Android-test. Extraire app-debug.apk et le transférer sur le téléphone. Utiliser uniquement sa propre compilation vérifiée. Le mode de test n’est pas destiné à une diffusion publique.
5. Pour le premier essai, autoriser les notifications et la localisation précise. Effectuer un petit trajet avec un passager. Contrôler que la notification reste visible et que la trace continue dans Waze. Voir la recette dans README.md.

Une compilation sur un nouvel agent GitHub peut changer la signature de test. Exporter le carnet avant toute réinstallation. Pour des mises à jour régulières, utiliser une clé de signature stable conservée hors du dépôt.
