# Owlet

Chaussette Owlet : rythme cardiaque, oxygène, mouvement et batterie dans Gladys.

## Installation

Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes. Cherchez **Owlet** et cliquez sur **Installer**. Attendez le démarrage du conteneur.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez l'email et le mot de passe de votre application Owlet Care, ainsi que la région (**Europe** si votre compte a été créé dans l'application européenne, sinon **Monde**). Le bouton **Tester le compte Owlet** vérifie ces informations. Les moniteurs Owlet n'ont pas d'interface locale : les données passent par le cloud Owlet (transport cloud uniquement), rafraîchies toutes les minutes par défaut. Votre mot de passe est conservé par Gladys et jamais écrit dans les logs.

## Appareils

Chaque chaussette de votre compte devient un appareil avec : rythme cardiaque, saturation en oxygène, mouvement, batterie et charge de la chaussette, chaussette connectée (au pied), et un interrupteur **base** pour allumer ou éteindre la base. Le rythme cardiaque et l'oxygène ne sont publiés que lorsque la chaussette est au pied.

## Scènes et tableaux de bord

**Déclencheurs** : _Alerte Owlet_ (rythme cardiaque haut ou bas, oxygène bas ou critique, batterie faible, chaussette déconnectée... avec les variables `alert`, `heart_rate`, `oxygen`) et _Chaussette mise ou retirée_. **Actions** : _Lire la chaussette maintenant_ (sorties : rythme cardiaque, oxygène, batterie, chaussette connectée) et _Allumer ou éteindre la base_. **Widget** : _Chaussette Owlet_, avec rythme cardiaque, oxygène et batterie en direct, l'état de la chaussette et de la base, et un bouton d'actualisation ; choisissez la chaussette dans les réglages du widget.

## Aide

Cette intégration n'est pas un dispositif médical et ne remplace jamais la surveillance directe de votre bébé. Une question ou un problème ? Posez-la sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-owlet/issues).
