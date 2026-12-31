# Primal Dawn — Ancient Amazon Survival

An open-world prehistoric Amazon survival game built with **Godot Engine 4.8** (3D Android APK) plus an instant **HTML5 Playable Web Edition** (works smoothly in Safari, iPhone, iPad, Android, and desktop browsers).

## Play & Download

- **Play Instantly in Browser (iPhone / Safari / Android / Desktop):** [btwharsh24.github.io/primal-dawn](https://btwharsh24.github.io/primal-dawn/)
- **Download 3D Android APK (`PrimalDawn.apk`, 62 MB):** [Latest GitHub Release (`v2.0`)](https://raw.githubusercontent.com/btwharsh24/primal-dawn/apk-v2.0/PrimalDawn.apk)

## 3D Android Build (`PrimalDawn.apk`) Highlights

- **Engine:** Godot 4.8-stable (Vulkan Mobile renderer, Jolt Physics, `arm64-v8a`, signed APK)
- **World:** 640m × 640m dense Amazon jungle basin with winding river, 2 mossy stone caves, Ancient Temple Ruins with Golden Chest, Tribal Village, Hunter Camp, and 3,200+ instanced flora props
- **Visuals:** Real CC0 1K Poly Haven HDRI skyboxes (`Day` / `Sunset` / `Night`), AmbientCG 1K PBR terrain textures (albedo, normal, roughness, AO), dynamic river water shader, and dedicated torch lighting at night
- **Models & Animations:** 66 CC0-1.0 `.glb` assets including a rigged human hunter (`Adventurer.glb`) and animated dinosaurs/animals (T-Rex, Velociraptor, Triceratops, Stegosaurus, Apatosaurus, Parasaurolophus, Stag, Deer, Wolf, Bull, Horse, Fox, Alpaca, Cow)
- **Smooth Motion System:** Spring damping, easing curves, dodge roll, and 5-phase spear throw arc inspired by `smoothmotionsSKILL.md`
- **Audio:** 14 natural Hindi neural voiceovers (`hi-IN-MadhurNeural`) + 10 layered jungle ambient & SFX tracks
- **Gameplay:** 5-mission campaign, survival stats (HP, Hunger, Thirst, Stamina), harvestable berry bushes, meat looting, spear hunting, torch toggle, Day/Sunset/Night switch, HIGH/MED/LOW graphics preset, and minimap

## Screenshots (Godot 4.8 3D Build)

![Title Screen](docs/01_title.jpg)

| Day Jungle | Ancient Temple Ruins |
| :---: | :---: |
| ![Day Jungle](docs/02_day_jungle.jpg) | ![Temple Ruins](docs/03_temple.jpg) |

| Tribal Village at Sunset | Night with Torch |
| :---: | :---: |
| ![Village Sunset](docs/04_village_sunset.jpg) | ![Night Torch](docs/05_night_torch.jpg) |

## Install `PrimalDawn.apk` on Android

1. Download `PrimalDawn.apk` from the [Releases page](https://raw.githubusercontent.com/btwharsh24/primal-dawn/apk-v2.0/PrimalDawn.apk).
2. Open the downloaded file on your Android phone (64-bit `arm64-v8a`).
3. Allow **"Install from unknown sources"** when prompted and tap **Install**.

> iPhone / iPad users: `.apk` files only run on Android. Open the [Play Instantly web link](https://btwharsh24.github.io/primal-dawn/) directly in Safari instead.

## Controls

### Browser / HTML5 Edition
- **Move:** Touch joystick (left side on mobile) or `WASD` / Arrow keys
- **Throw Spear:** `SPEAR` button, Click, or `Space`
- **Dodge Roll:** `ROLL` button or `Shift`
- **Interact (Drink / Berries / Meat):** `USE` button or `E`
- **Toggle Torch:** `TORCH` button or `T`

### Android 3D Edition
- Left-side virtual joystick to move, right-side drag to look around
- On-screen buttons: `SPEAR`, `JUMP`, `ROLL`, `RUN`, `TORCH`, and context actions (`DRINK` / `BERRY` / `EAT MEAT`)

## Asset Credits (CC0-1.0)

- 3D Models: Quaternius (`trebeljahr/quaternius-showcase`, CC0-1.0)
- HDRI Skyboxes: Poly Haven (CC0)
- PBR Terrain Textures: AmbientCG (CC0)
- Engine: Godot Engine 4.8 (MIT)
