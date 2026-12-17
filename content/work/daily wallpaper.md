---
title: daily wallpaper
description: random wallpapers daily
date: 2026-11
link: https://github.com/ParkerDemelia/daily-wallpaper
logo:
tagline:
draft: false
---
i was tired of the default mac wallpapers, so i built a simple script to fetch new ones daily

![[wallpaper.jpg|my phone wallpaper refreshes at 3am daily|400]]
![[desktopwallpaper.jpeg|my mac wallpaper refreshes at 6am daily|400]]

**here's how i did it:**
- An API Fetch from the Art Institute of Chicago returns both Portrait and Landscape Paintings each day.
- A shortcuts automation runs daily on my devices, calling this API, and setting it's result as the wallpaper. 

> **you can deploy it here as an Apple Shortcut:**
 >- For [Mac](https://www.icloud.com/shortcuts/c0c01679fa7a423f92701e1ea0c7d66c)
>- For [iPhone](https://www.icloud.com/shortcuts/b8066f8a01594e0b85a759243f211c31)
>- Visit [Repo](https://github.com/ParkerDemelia/daily-wallpaper)