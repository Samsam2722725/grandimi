/* CALCULATEUR DE TAILLE ADULTE — tout se passe dans la page, rien n'est envoyé.

   Méthode : Khamis-Roche, la même table que le moteur du site
   (internal/estimator/khamis_roche_table.go). Une ligne par demi-année,
   de 4 à 17,5 ans ; les coefficients travaillent en POUCES et en LIVRES.

   Avant 4 ans la table n'existe pas, et avec des valeurs impossibles
   (999999 kg) elle rend un nombre négatif : dans ces deux cas on
   applique la formule mi-parentale expliquée plus bas dans la page.

   Les valeurs absurdes sont acceptées exprès : s'amuser avec les
   chiffres fait partie de l'outil. */
(function () {
  'use strict'

  var GARCON = [
    [-10.2567, 1.23812, -0.087235, 0.50286],
    [-10.719, 1.15964, -0.074454, 0.52887],
    [-11.0213, 1.10674, -0.064778, 0.53919],
    [-11.1556, 1.0748, -0.05776, 0.53691],
    [-11.1138, 1.05923, -0.052947, 0.52513],
    [-11.0221, 1.05542, -0.049892, 0.50692],
    [-10.9984, 1.05877, -0.048144, 0.48538],
    [-11.0214, 1.06467, -0.047256, 0.46361],
    [-11.0696, 1.06853, -0.046778, 0.44469],
    [-11.122, 1.06572, -0.046261, 0.43171],
    [-11.1571, 1.05166, -0.045254, 0.42776],
    [-11.1405, 1.02174, -0.043311, 0.43593],
    [-11.038, 0.97135, -0.039981, 0.45932],
    [-10.8286, 0.89589, -0.034814, 0.50101],
    [-10.4917, 0.81239, -0.02905, 0.54781],
    [-10.0065, 0.74134, -0.024167, 0.58409],
    [-9.3522, 0.68325, -0.020076, 0.60927],
    [-8.6055, 0.63869, -0.016681, 0.62279],
    [-7.8632, 0.60818, -0.013895, 0.62407],
    [-7.1348, 0.59228, -0.011624, 0.61253],
    [-6.4299, 0.59151, -0.009776, 0.58762],
    [-5.7578, 0.60643, -0.008261, 0.54875],
    [-5.1282, 0.63757, -0.006988, 0.49536],
    [-4.5092, 0.68548, -0.005863, 0.42687],
    [-3.9292, 0.75069, -0.004795, 0.34271],
    [-3.4873, 0.83375, -0.003695, 0.24231],
    [-3.283, 0.9352, -0.00247, 0.1251],
    [-3.4156, 1.05558, -0.001027, -0.0095]
  ]
  var FILLE = [
    [-8.1325, 1.24768, -0.19435, 0.44774],
    [-6.47656, 1.22177, -0.18519, 0.41381],
    [-5.13582, 1.19932, -0.1753, 0.38467],
    [-4.13791, 1.1788, -0.16484, 0.36039],
    [-3.51039, 1.15866, -0.154, 0.34105],
    [-3.14322, 1.13737, -0.14294, 0.32672],
    [-2.87645, 1.11342, -0.13184, 0.31748],
    [-2.66291, 1.08525, -0.12086, 0.3134],
    [-2.45559, 1.05135, -0.11019, 0.31457],
    [-2.20728, 1.01018, -0.09999, 0.32105],
    [-1.87098, 0.9602, -0.09044, 0.33291],
    [-1.0633, 0.89989, -0.08171, 0.35025],
    [0.33468, 0.82771, -0.07397, 0.37312],
    [1.97366, 0.74213, -0.06739, 0.40161],
    [3.50436, 0.67173, -0.06136, 0.42042],
    [4.57747, 0.6415, -0.05518, 0.41686],
    [4.84365, 0.64452, -0.04894, 0.3949],
    [4.27869, 0.67386, -0.04272, 0.3585],
    [3.21417, 0.7226, -0.03661, 0.31163],
    [1.83456, 0.78383, -0.03067, 0.25826],
    [0.32425, 0.85062, -0.025, 0.20235],
    [-1.13224, 0.91605, -0.01967, 0.14787],
    [-2.35055, 0.97319, -0.01477, 0.0988],
    [-3.10326, 1.01514, -0.01037, 0.05909],
    [-3.17885, 1.03496, -0.00655, 0.03272],
    [-2.41657, 1.02573, -0.0034, 0.02364],
    [-0.65579, 0.98054, -0.001, 0.03584],
    [2.26429, 0.89246, 0.00057, 0.07327]
  ]
  var CM_PAR_POUCE = 2.54
  var KG_PAR_LIVRE = 0.45359237

  function coefficients(age, sexe) {
    var table = sexe === 'F' ? FILLE : GARCON
    var position = Math.min(27, Math.max(0, (age - 4) * 2))
    var i = Math.min(26, Math.floor(position))
    var t = position - i
    return table[i].map(function (v, k) {
      return v + t * (table[i + 1][k] - v)
    })
  }

  /* Tailles en cm, poids en kg. Rend la taille adulte en cm. */
  function tailleAdulte(p) {
    var miParentale = Math.max(0, (p.pere + p.mere + (p.sexe === 'F' ? -13 : 13)) / 2)
    var estimation = miParentale
    if (p.age >= 4) {
      var poids = p.poids > 0 ? p.poids : 19 * Math.pow(p.taille / 100, 2)
      var c = coefficients(p.age, p.sexe)
      var kr =
        CM_PAR_POUCE *
        (c[0] +
          (c[1] * p.taille) / CM_PAR_POUCE +
          (c[2] * poids) / KG_PAR_LIVRE +
          (c[3] * (p.pere + p.mere)) / 2 / CM_PAR_POUCE)
      if (kr > 0) estimation = kr
    }
    // Personne ne rapetisse : la taille du jour est un plancher.
    return Math.max(p.taille, estimation)
  }

  /* Même écriture que les cases : « 168 cm » en centimètres, « 1m68 »
     ailleurs. On compare d'un coup d'œil avec la taille d'aujourd'hui. */
  function enClair(cm, unite) {
    var n = Math.round(cm)
    if (unite === 'cm' || n < 100) return n + ' cm'
    return Math.floor(n / 100) + 'm' + String(n % 100).padStart(2, '0')
  }

  if (typeof module !== 'undefined') module.exports = tailleAdulte
  if (typeof document === 'undefined') return

  var form = document.getElementById('calc-form')
  var resultat = document.getElementById('calc-resultat')
  var phrase = document.getElementById('calc-valeur')
  var erreur = document.getElementById('calc-erreur')
  var onglets = document.querySelectorAll('.calc-onglets button')
  var TAILLES = ['taille', 'mere', 'pere']
  var unite = 'cm'

  function nombre(nom) {
    var brut = form.elements[nom].value.replace(/\s/g, '').replace(',', '.')
    return brut === '' ? NaN : Number(brut)
  }
  function ecrire(nom, valeur, decimales) {
    form.elements[nom].value = String(+valeur.toFixed(decimales)).replace('.', ',')
  }

  function lireTaille(nom) {
    var v = nombre(nom)
    if (unite === 'm') return v * 100
    if (unite === 'us') {
      var pouces = nombre(nom + '-po')
      return (v * 12 + (isNaN(pouces) ? 0 : pouces)) * CM_PAR_POUCE
    }
    return v
  }
  function lirePoids() {
    return nombre('poids') * (unite === 'us' ? KG_PAR_LIVRE : 1)
  }

  function changerUnite(nouvelle) {
    if (nouvelle === unite) return
    var tailles = TAILLES.map(lireTaille)
    var poids = lirePoids()
    unite = nouvelle
    TAILLES.forEach(function (nom, i) {
      var cm = tailles[i]
      form.elements[nom + '-po'].value = ''
      if (isNaN(cm)) form.elements[nom].value = ''
      else if (unite === 'cm') ecrire(nom, cm, 1)
      else if (unite === 'm') ecrire(nom, cm / 100, 3)
      else {
        var total = Math.round((cm / CM_PAR_POUCE) * 100) / 100
        ecrire(nom, Math.floor(total / 12), 0)
        ecrire(nom + '-po', total % 12, 2)
      }
    })
    if (isNaN(poids)) form.elements.poids.value = ''
    else ecrire('poids', unite === 'us' ? poids / KG_PAR_LIVRE : poids, 1)
    onglets.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.unite === unite))
    })
    form.querySelectorAll('[data-us]').forEach(function (e) {
      e.hidden = unite !== 'us'
    })
    form.querySelectorAll('[data-taille]').forEach(function (e) {
      e.textContent = unite === 'us' ? 'pi' : unite
    })
    form.querySelector('[data-poids]').textContent = unite === 'us' ? 'lb' : 'kg'
  }
  onglets.forEach(function (b) {
    b.addEventListener('click', function () {
      changerUnite(b.dataset.unite)
    })
  })

  form.addEventListener('submit', function (e) {
    e.preventDefault()
    var p = {
      age: nombre('age'),
      sexe: form.elements.sexe.value,
      taille: lireTaille('taille'),
      poids: lirePoids(),
      mere: lireTaille('mere'),
      pere: lireTaille('pere'),
    }
    var ok = ['age', 'taille', 'poids', 'mere', 'pere'].every(function (k) {
      return isFinite(p[k]) && p[k] >= 0
    })
    erreur.hidden = ok
    if (!ok) {
      resultat.hidden = true
      return
    }
    phrase.textContent = enClair(tailleAdulte(p), unite)
    resultat.hidden = false
    if (document.activeElement) document.activeElement.blur()
    resultat.scrollIntoView({ block: 'start' })
  })
  form.addEventListener('reset', function () {
    resultat.hidden = true
    erreur.hidden = true
  })
})()
