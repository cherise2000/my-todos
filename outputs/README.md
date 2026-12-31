# Little by Little

A calm life organizer prototype with life areas, AI task planning, editable draft steps, task-specific confirmed steps, progress, and a draggable day/week/month calendar.

## Run the app with AI planning

Requires Node.js 20 or later and an OpenAI API key.

```sh
cd /path/to/the/project
OPENAI_API_KEY=your_key_here node outputs/server.mjs
```

Then open <http://127.0.0.1:4173>. The API key stays on the local server and is never sent to the browser. The app sends the problem description and selected life area to the OpenAI Responses API to generate an outline. You can set `OPENAI_MODEL` to use another model available to your API account and `PORT` to change the local port.

The app stores tasks, confirmed steps, and calendar selections in this browser's local storage. They remain on this device/browser profile.

## Included flow

1. Choose a life area in the sidebar and describe a problem by typing or speaking.
2. Generate one shared outline with a step count adapted to the task.
3. Create or select a named task below the outline and add only the steps you want to keep.
4. Review confirmed steps by task, edit or remove tasks, check steps off, and see progress update.
5. Drag confirmed steps onto a calendar date, then choose all day or an exact time. Optionally repeat the step on selected weekdays; matching calendar dates show copies each week. Switch between day, week, or month views.

There are no countdown timers or streaks.

## Test from an iPhone on the same Wi-Fi

1. Start the server on your Mac with `node outputs/server.mjs` (add `OPENAI_API_KEY` first if you want live AI suggestions).
2. Find your Mac's local IP in Terminal with `ipconfig getifaddr en0` (Wi-Fi).
3. On the iPhone, open Safari and visit `http://<Mac-IP>:4173`, replacing `<Mac-IP>` with the number from Terminal, for example `http://192.168.1.20:4173`.
4. Keep the Mac awake and the server running while testing. The app's saved tasks and calendar will be separate on the iPhone because each browser keeps its own local data.
