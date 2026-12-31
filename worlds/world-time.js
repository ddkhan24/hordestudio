/* One World clock calculation for turns, explicit advances and background time. */
(function (root) {
    'use strict';

    const integer = (value, fallback) => {
        const n = Number(value);
        return value != null && value !== '' && Number.isSafeInteger(Math.trunc(n)) ? Math.trunc(n) : fallback;
    };
    function getWorldTimeData(world, sess) {
        sess.turnCount = Math.max(1, integer(sess.turnCount,1));
        sess.bonusTimeMinutes = integer(sess.bonusTimeMinutes,0);
        const timeStep = Math.max(0,integer(world.hudConfig?.timeStep,5));
        const startMinutes = Math.max(0, Math.min(23,integer(world.hudConfig?.startTimeHours,8))) * 60
            + Math.max(0, Math.min(59,integer(world.hudConfig?.startTimeMinutes,0)));
        const totalElapsedMinutes = (sess.turnCount - 1) * timeStep + sess.bonusTimeMinutes;
        const clock = sess.worldClock;
        const adjusted = clock && Number.isFinite(clock.absoluteMinutes)
            && Number.isFinite(clock.turnCount) && Number.isFinite(clock.bonusTimeMinutes)
            ? clock.absoluteMinutes + (sess.turnCount - clock.turnCount) * timeStep
                + (sess.bonusTimeMinutes - clock.bonusTimeMinutes)
            : startMinutes + totalElapsedMinutes;
        const currentTotalMinutes = Math.max(0,integer(adjusted,startMinutes));
        sess.worldClock = {
            absoluteMinutes: currentTotalMinutes,
            turnCount: sess.turnCount,
            bonusTimeMinutes: sess.bonusTimeMinutes || 0
        };

        const days = Math.floor(currentTotalMinutes / (24 * 60)) + 1;
        const totalMinutesToday = ((currentTotalMinutes % (24 * 60)) + (24 * 60)) % (24 * 60);
        const hours24 = Math.floor(totalMinutesToday / 60);
        const mins = totalMinutesToday % 60;

        return { days, hours24, mins, totalMinutesToday, currentTotalMinutes, timeStep, startMinutes };
    }

    // Use UTC civil dates. Host time zones and daylight saving must not
    // change a weekday or skip a day in a saved simulation.
    function calendar(startDate, day = 1) {
        if (typeof startDate !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(startDate)
            || startDate.startsWith('0000-') || !Number.isSafeInteger(day) || day < 1) return null;
        const date = new Date(startDate + 'T00:00:00Z');
        if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== startDate) return null;
        date.setUTCDate(date.getUTCDate() + day - 1);
        if (!Number.isFinite(date.getTime()) || date.getUTCFullYear() > 9999) return null;
        return { date:date.toISOString().slice(0,10),
            weekday:['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][date.getUTCDay()] };
    }

    function period(hour) {
        if (hour < 5 || hour >= 22) return 'Deep Night';
        if (hour < 7) return 'Dawn';
        if (hour < 12) return 'Morning';
        if (hour < 14) return 'Midday';
        if (hour < 17) return 'Afternoon';
        return hour < 19 ? 'Sunset' : 'Evening';
    }

    function advanceMinutes(world, sess, minutes) {
        const before = getWorldTimeData(world, sess).currentTotalMinutes;
        const after = integer(before + Math.max(0,integer(minutes,0)),before);
        sess.worldClock.absoluteMinutes = after;
        return { before, after };
    }

    function setAbsoluteMinutes(world, sess, minutes) {
        const before = getWorldTimeData(world, sess).currentTotalMinutes;
        const target = Math.max(0,integer(minutes,before));
        sess.bonusTimeMinutes = integer(sess.bonusTimeMinutes + (target - before),0);
        sess.worldClock.absoluteMinutes = target;
        sess.worldClock.bonusTimeMinutes = sess.bonusTimeMinutes;
        return getWorldTimeData(world, sess);
    }

    // A correction changes the clock without undoing events. Keep the
    // remaining time on in-flight actions, including a walk over midnight.
    // Calendar appointments and historical records retain their dates.
    function rebaseSimulation(sess, before, target) {
        const shift = target - before;
        if (!Number.isSafeInteger(shift) || !shift) return;
        sess.lastScheduleMinute = sess.lastNpcSimulationMinute = sess.lastLivingWorldMinute = target;
        if (Number.isFinite(sess.lastSocialMinute)) sess.lastSocialMinute = target;
        const move = (data, ...fields) => {
            for (const key of fields) if (Number.isFinite(data?.[key])) data[key] += shift;
        };
        move(sess.vehicleTrip,'departure','arrival');
        for (const state of Object.values(sess.entityStates || {})) {
            for (const data of [state?.needState, state?.healthState, state?.personalityState])
                if (data) data.lastMinute = target;
            move(state?.journey, 'departureMinute', 'arrivalMinute', 'segmentStartMinute');
            move(state?.personalityState, 'goalCommitmentUntil');
            move(state?.errand, 'dutyAt', 'deferUntil');
            move(state?.rpgLife, 'minute', 'tryKitchenAt');
            move(state?.rpgLife?.rest, 'until');
            const life = state?.socialLife;
            move(life, 'holdUntil', 'next');
            move(life?.visit, 'until', 'resume');
            move(life?.plan, 'created', 'due');
        }
    }

    // A long wait can cross several recurrences. Resolve the event once
    // and keep the next due time on the original cadence.
    function nextOccurrence(due, interval, now) {
        const step = integer(interval, 0);
        if (step <= 0) return null;
        const start = integer(due, now);
        return start > now ? start : start + (Math.floor((now - start) / step) + 1) * step;
    }

    function backgroundPolicy(world, sess, globalDefault = false) {
        const override = sess?.settings?.timeAdvancesWhenAway;
        const enabled = override === true || override === false
            ? override : (world?.settings?.timeAdvancesWhenAway === true || globalDefault === true);
        if (!enabled) return { enabled: false, reason: 'disabled' };
        const timeStep = world?.hudConfig?.timeStep !== undefined ? world.hudConfig.timeStep : 5;
        return Number(timeStep) === 0
            ? { enabled: false, reason: 'paused' }
            : { enabled: true, reason: null };
    }

    const api = Object.freeze({ calendar, period, getWorldTimeData, advanceMinutes, setAbsoluteMinutes, rebaseSimulation, nextOccurrence, backgroundPolicy });
    root.HordeWorldTime = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
