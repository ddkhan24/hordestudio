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

    const api = Object.freeze({ getWorldTimeData, advanceMinutes, setAbsoluteMinutes, backgroundPolicy });
    root.HordeWorldTime = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
