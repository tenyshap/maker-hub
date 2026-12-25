# Maker Hub

A workbench for robotics projects: plan, design a part, 3D print it, code a robot, test it and log the build.

It is built around the Makeblock mBot2, Tinkercad, Onshape, mBlock and a Bambu Lab A1 printer, but most of it works with other robots and printers.

## What it does

- **Missions:** a robot name plate and a front bumper, each with variations to choose from
- **Custom projects:** write your own spec and plan
- **Part maker:** type measurements, see the part in 3D and save an STL file, with no account
- **Code levels:** blocks, then reading, changing, fixing and writing Python
- **Help levels:** step by step, hints only, or goal only
- **Tests and a build log** with photos
- **Offline:** it installs as an app from Chrome or Edge

It has no accounts, no tracking and no ads. Projects are saved only in the browser on that computer.

## Put it online with GitHub Pages

1. Upload everything in this folder to a public repository.
2. Go to **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`. Save.
4. After a minute or two, your link appears at the top of that page.

## Install it on a computer

Open the link in Chrome or Edge and click the install icon in the address bar.

## Change what it teaches

Missions, hints and code samples are all in `js/data.js`. Part shapes are in `js/parts.js`. There is no build step.

## Safety

3D printers have hot, moving parts, and small prints can be a choking hazard. An adult should be nearby for printing.

## Credits

Uses [earcut](https://github.com/mapbox/earcut) (ISC) and the [IBM Plex Sans](https://github.com/IBM/plex) font (OFL). Their licenses are in `vendor` and `fonts`.

This is an independent project. It is not made or endorsed by Makeblock, Autodesk, Onshape or Bambu Lab.
