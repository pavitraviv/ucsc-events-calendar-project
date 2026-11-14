---
id: US-3.1.2
story: US-3.1
sprint: 3
assignee: Linse
estimate_hours: 2
---

# Make Search Filters Work

## Description
Serves US-3.1 . This task covers making the search *typing* bar work so that evenst can be searchable by name or without filtering. US-3.1.1 is another separate task for only filtering. 

## Specs
- All events can be searched by title/ name
- Should work *with* filtering options not against or ignorant of. 
- Search should work with typos/ similar words or phrasing
- Will return statement error only if no similar events exist. 

## Requirements
- Use the existing search bar.
- Should be accessible as a poster & viewer.
- Does not change the filters. 

## Acceptance criteria
1. Event can be searched by typing in name
2. Applying filters will not crash searching. 
3. Searches with typos can return statment error on spelling. 
4. Will return statment error if exact match doesn't exist. 