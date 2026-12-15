# Reddit Clone Frontend (React + Vite)

## Run

```
npm install
npm run dev
```

Opens on http://localhost:5173. The backend must be running on port 5000.
The API address is in `.env` (`VITE_API_URL`). Change it when you deploy.

## Pages

| Route | Page |
|---|---|
| `/` | Feed (new / top, pagination) |
| `/login`, `/register` | Auth |
| `/posts/:id` | Post detail: vote, AI summary, edit/delete, comments with replies |
| `/create` | Create post (login required) |
| `/communities` | List and create communities |
| `/community/:id` | Posts in a community, join/leave |
| `*` | 404 |

## If something does not work, check these files first

- `src/api/endpoints.js`: every backend path in one place. The community join/leave paths
  and the register/login field names are guesses, match them to `communityRoutes.js` and `authRoutes.js`.
- `src/context/AuthContext.jsx`: expects login to return `{ token, user }`. If the user object
  is missing, it reads the id from the JWT payload (`id`, `userId` or `_id`).

## Known limits (backend side)

- Posts return `authorId` and `communityId` as plain ids, so the author name is not shown on post
  cards. To show it, add `.populate('authorId', 'username')` in `post.js` GET routes.
- The backend has no "my vote" endpoint, so the highlighted arrow is remembered in localStorage.
- Join/leave state is also remembered in localStorage.
