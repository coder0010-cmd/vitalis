# PROJECT VITALIS

**Explore the Architecture of Human Life** — An interactive 3D biomedical visualization platform for Cardiovascular (`VITALIS CARDIO`) and Neuroscience (`VITALIS NEURO`) education, built on real segmented open-source anatomy meshes (Z-Anatomy / BodyParts3D).

## Modules
1. **Home** — Entry command view launching `CARDIO`, `NEURO`, `Anatomy Library`, and `About`.
2. **VITALIS CARDIO** — Real 3D heart & systemic vasculature (`Heart Focus` & `Full Vascular`), selectable chambers/valves/coronaries/great vessels/arteries/veins, cutaway section planes (`Anterior Cutaway`, `Longitudinal`, `Transverse`), valve & chamber filters, animated **Pulmonary** & **Systemic** blood flow with slow/normal speed, systolic/diastolic valve timing pulse, and step-by-step pathway mode.
3. **VITALIS NEURO** — Real 3D brain (`Brain Anatomy` & `Circle of Willis`), cerebral lobes, cerebellum, brainstem, thalamus, hypothalamus, hippocampus, amygdala, basal ganglia, pituitary & pineal glands, ventricular CSF system, **Circle of Willis**, dural venous sinuses, and sagittal/coronal/axial clipping planes.
4. **Anatomy Library** — Searchable & filterable registry clearly distinguishing `Verified GLB` structures from `Reference Only` unsegmented textbook notes.
5. **About** — Full open-license attribution, dataset scope disclosure, and non-diagnostic disclaimer.

## Local Development
```bash
npm install
npm run dev
npm run build
```

## License & Credits
See [ATTRIBUTION.md](ATTRIBUTION.md) and `public/models/License.txt`. Derived from Z-Anatomy (CC-BY-SA 4.0) and BodyParts3D (CC-BY-SA 2.1 JP) with non-commercial educational attribution. Not for clinical diagnosis.
