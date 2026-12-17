---
title: simple budget tracker
description: how i track my budget while traveling
date: 2026-01
link: https://github.com/ParkerDemelia/data-tracking
logo:
tagline:
draft: false
---
at the start of my backpacking trip, I made a goal to track my expenses for the entire trip, and this is the solution I came up with:

**to explain it brief:**
	I have a cloud database (Notion) that stores entries from an ai agent (Poke) and they are viewable on my site (sorted, by category). 

**here's how i did it:**

1. Create a Notion Database with desired fields
	1. Title, Price, Date, Category, Location
2. Sign up for [Poke.com](https://poke.com/)
	1. Connect Notion Integration
	2. Brief with "when I say a price and item, add to notion database for expenses"
	3. **On its own, this is done! You can freely track expenses.** 

**now, to sort/categorize expenses:**
![[expense-dashboard.png|402]]
1. Create a notion [Developer Connection](https://app.notion.com/developers/connections) 
	1. Save the *connection* *secret*
	2. Invite this Connection to Notion database
	3. Copy the database's *data source ID* (database `•••` → Manage data sources → Copy data source ID)
	4. Point your favorite ai agent at [my starter repo](https://github.com/ParkerDemelia/data-tracking):

```agent
Clone https://github.com/ParkerDemelia/data-tracking and set it up for me. I have a Notion developer connection secret and the data source ID for my expenses database. Ask me for both, put them in .env.local, and get the dashboard running.
```






This system has allowed me to track every single expense of 2026 with little to no forethought.