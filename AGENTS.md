# AGENTS.md

Selle projekti töövoo reeglid. Neid järgivad nii inimene kui ka AI-abiline. Samu põhimõtteid kasutatakse ka hobiprojektides.

## Issue'd ja vastuvõtukriteeriumid

- Iga sisulise muudatuse jaoks luuakse enne töö alustamist GitHubi issue.
- Igal issue'l on vastuvõtukriteeriumid märkeruutudena (`- [ ] ...`). Kriteerium peab olema kontrollitav.
- Issue loetakse valmis, kui kõik kriteeriumid on täidetud ja üle kontrollitud.

## Connextra vormis pealkirjad ja veateated

- Issue pealkiri on Connextra vormis: **„<rollina> soovin <mida>, et <miks>“**.
  Näide: „Mängijana soovin mängu lähtestada, et saaksin otsast alustada“.
- Ka veateated (bug'id) pealkirjastatakse samas vormis. Näide: „Mängijana soovin, et õige päring loetaks õigeks, et saaksin edasi mängida“.
- Vea kirjelduses on: sammud vea kordamiseks, oodatud tulemus ja tegelik tulemus.

## Duplikaatide kontrollimine

- Enne uue issue loomist otsitakse olemasolevate seast (nii avatud kui ka suletud), kas sama asi on juba kirjas.
- Duplikaadi korral uut issue'd ei looda, vaid täiendatakse olemasolevat.

## Eraldi tööharud

- Iga issue jaoks tehakse eraldi tööharu nimega `task/<number>-<lühikirjeldus>`.
- `main`-harusse otse ei commit'ita.

## Ühendamine pärast kinnitust

Muudatus ühendatakse alles siis, kui projekti omanik on selle kinnitanud. Seejärel:

1. ühendatakse muudatused **ühe commit'ina** `main`-harusse;
2. tehakse `git push`;
3. suletakse issue;
4. kustutatakse tööharu.
