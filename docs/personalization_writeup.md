# Personalization Engine — Technical Writeup

## Overview

Evently uses a **content-based filtering** approach to deliver personalized event recommendations. This document explains the architecture, the time-decay algorithm, and compares content-based vs. collaborative filtering approaches.

---

## 1. Content-Based Filtering (Our Approach)

### How It Works

Content-based filtering recommends items based on **what the user has already interacted with**. It builds a preference profile by analyzing the attributes (categories, venues, types) of events the user has viewed, saved, or clicked.

### Our Implementation

```
User interacts with Music events → Music score ↑
User interacts with Sports events → Sports score ↑
Recent signals have MORE weight than older ones
```

#### Signal Processing Pipeline

1. **Collect Signals** — Every `view`, `save`, `click` is recorded with timestamps
2. **Apply Time Decay** — Recent interactions matter more
3. **Aggregate by Category** — Sum weighted scores per category
4. **Calculate Preferences** — Normalize scores to build a user profile
5. **Boost Matching Events** — Events matching top categories get ranked higher

### Time Decay Formula

```
weight = exp(-decayRate × hoursSinceSignal)
```

| Parameter | Value | Explanation |
|-----------|-------|-------------|
| `decayRate` | 0.0041 | Derived from 7-day half-life |
| Half-life | 7 days | Signal loses 50% weight after 7 days |

**Why 7 days?**  
Events are time-sensitive. A user's interest in "outdoor concerts" during summer should matter more than their interest in "holiday markets" from 6 months ago. 7 days balances recency with having enough signal history.

### Action Weights

| Action | Weight | Rationale |
|--------|--------|-----------|
| `view` | 1.0 | Passive interest signal |
| `click` | 2.0 | Active engagement |
| `save` | 3.0 | Strong explicit interest |
| `unsave` | -1.5 | Negative signal correction |

### Dwell Time Bonus

For `view` signals, we apply a logarithmic dwell time bonus:

```
dwellBonus = 1.0 + ln(1 + dwellTimeSeconds / 10)
```

This rewards users who spend more time reading event details without over-weighting extreme outliers.

### Final Ranking Formula

```
Final Score = SearchScore + PreferenceBoost + TimeDecayBoost
```

- **SearchScore**: Typesense text match relevance (0 if browsing)
- **PreferenceBoost**: Category preference × 50 (normalized)
- **TimeDecayBoost**: Upcoming event proximity bonus (exponential, max 20)

---

## 2. Collaborative Filtering (Alternative)

### How It Works

Collaborative filtering recommends items based on **what similar users liked**. It finds users with similar behavior patterns and suggests items those similar users enjoyed.

### Types

- **User-User CF**: "Users who liked what you liked also liked X"
- **Item-Item CF**: "People who saved Event A also saved Event B"

### Advantages

- Can discover unexpected interests (serendipity)
- No need to understand item attributes
- Works well with large, active user bases

### Limitations for Evently

- **Cold Start Problem** — New users have no interaction history
- **Data Sparsity** — Events are ephemeral; they expire and new ones appear constantly
- **Requires Scale** — Needs thousands of active users to find meaningful patterns
- **Computational Cost** — Matrix factorization is expensive at scale

---

## 3. Why Content-Based Filtering is Better Here

### The Cold Start Problem

| Scenario | Content-Based | Collaborative |
|----------|---------------|---------------|
| Brand new user | Falls back to popular/recent events | Cannot recommend anything |
| User with 3 interactions | Can already boost matching categories | Insufficient data for similarity |
| User with 50+ interactions | Highly personalized profile | Starts becoming useful |

### Event-Specific Challenges

1. **Ephemeral Content** — Events expire. Unlike movies or products, you can't recommend an event that already happened.
2. **Geographic Constraint** — A great music event in Tokyo is useless for a user in NYC. Content-based naturally pairs with geo-filtering.
3. **Small User Base** — At launch, collaborative filtering has no users to collaborate with.
4. **Category Transferability** — If a user likes "Rock Concerts," content-based immediately boosts all Music events. CF would need to see explicit overlap.

### Our Advantages

| Feature | Benefit |
|---------|---------|
| No minimum user count | Works from day one |
| Transparent | Users understand "I liked Music → I see Music" |
| Fast computation | Simple aggregation vs. matrix factorization |
| Privacy-friendly | No cross-user data sharing needed |
| Real-time updates | New signal → immediately updated profile |

### Our Limitations

| Limitation | Mitigation |
|------------|------------|
| Filter bubble (only sees similar content) | Mix in popular/trending events |
| Can't discover new interests | Category diversity injection in feed |
| Requires explicit categorization | Typesense faceting provides this |
| No social proof | Could add "Popular nearby" section |

---

## 4. Future Improvements

1. **Hybrid Approach** — Combine content-based (80%) with collaborative signals (20%) once user base grows
2. **Implicit Signals** — Track scroll velocity, time-of-day preferences, weather correlation
3. **A/B Testing** — Compare time-decay half-lives (3 days vs. 7 days vs. 14 days)
4. **Embedding-Based Similarity** — Use text embeddings for event descriptions to find semantically similar events
5. **Contextual Bandits** — Explore/exploit tradeoff to balance personalization with discovery

---

## 5. Architecture Diagram

```
┌─────────────┐     ┌──────────────┐     ┌─────────────────┐
│  User Action │────>│ Signal Store │────>│  Time Decay     │
│  (view/save) │     │  (SQLite)    │     │  Engine         │
└─────────────┘     └──────────────┘     └────────┬────────┘
                                                   │
                                          ┌────────▼────────┐
                                          │ Category Profile │
                                          │ {Music: 4.2,    │
                                          │  Sports: 2.1}   │
                                          └────────┬────────┘
                                                   │
                    ┌──────────────┐     ┌─────────▼────────┐
                    │  Typesense   │────>│  Score & Rank    │
                    │  Search      │     │  Events          │
                    └──────────────┘     └────────┬─────────┘
                                                  │
                                         ┌────────▼────────┐
                                         │ Personalized    │
                                         │ Feed Response   │
                                         └─────────────────┘
```

---

*Last updated: May 2026*
