(function () {
    'use strict';

    var TSaka = [0, 0, 0, 0, 0];
    var TSao = [0, 0, 0, 0, 0];
    var winners = [-1, -1, -1, -1, -1];
    var countdownTimer = null;
    var isRunning = false;
    var manualPenalties = [
        [false, false, false, false],
        [false, false, false, false]
    ];
    var senshu1Clicked = false;
    var senshu2Clicked = false;
    var yukoCounts = [0, 0];
    var h1Clicked = false;
    var h2Clicked = false;
    var h1Button = null;
    var h2Button = null;
    var winHistory = [];

    var countdownElement = document.getElementById('countdown');
    var initialTime = readInitialTime();
    var tenths = initialTime * 10;
    var sound = new Audio('sound/censor-beep-1sec-8112.mp3');

    function readInitialTime() {
        if (!countdownElement) {
            return 60;
        }

        var text = countdownElement.textContent.match(/(\d+):(\d+)/);
        if (!text) {
            return 60;
        }

        return (parseInt(text[1], 10) * 60) + parseInt(text[2], 10);
    }

    function formatTime(time) {
        return time < 10 ? '0' + time : String(time);
    }

    function kumite() {
        window.location.href = 'index.html';
    }

    function changeColor(color) {
        if (countdownElement) {
            countdownElement.style.color = color;
        }
    }

    function updateCountdown() {
        if (!countdownElement) {
            return;
        }

        var minutes = Math.floor((tenths / 10) / 60);
        var seconds = Math.floor((tenths / 10) % 60);
        countdownElement.textContent = formatTime(minutes) + ':' +
            formatTime(seconds) + '.' + (tenths % 10);
    }

    function startCountdown() {
        if (!isRunning && tenths > 0) {
            countdownTimer = setInterval(updateTime, 100);
            isRunning = true;
        }
        syncCountdownToggle();
    }

    function toggleCountdown() {
        if (isRunning) {
            stopCountdown();
        } else {
            startCountdown();
        }
    }

    function syncCountdownToggle() {
        var toggleButton = document.getElementById('countdownToggleButton');
        if (!toggleButton) {
            return;
        }

        toggleButton.textContent = isRunning ?
            (toggleButton.getAttribute('data-pause-label') || 'Tạm dừng (2)') :
            (toggleButton.getAttribute('data-start-label') || 'Bắt đầu (1)');
        toggleButton.classList.toggle('is-running', isRunning);
        toggleButton.setAttribute('aria-pressed', String(isRunning));
    }

    function stopCountdown() {
        changeColor('white');
        clearInterval(countdownTimer);
        isRunning = false;
        syncCountdownToggle();
    }

    function resetCountdown() {
        stopCountdown();
        tenths = initialTime * 10;
        updateCountdown();
        removeElementClass('score1', 'flashing');
        removeElementClass('score2', 'flashing');
    }

    async function updateSeconds() {
        var newSeconds = await window.askForSeconds();
        if (newSeconds !== null) {
            initialTime = newSeconds;
            tenths = newSeconds * 10;
            updateCountdown();
        }
    }

    function updateTime() {
        if (tenths > 0) {
            tenths -= 1;
            updateCountdown();

            if (tenths / 10 < 15) {
                changeColor('red');
            } else if (tenths / 10 >= (initialTime - 15)) {
                changeColor('white');
            } else {
                changeColor('yellow');
            }
        } else {
            clearInterval(countdownTimer);
            isRunning = false;
            changeColor('white');
            syncCountdownToggle();
        }

        if (tenths / 10 === 15) {
            sound.play();
        }

        if (tenths === 0) {
            sound.play();
            showMatchResult();
        }
    }

    function addElementClass(id, className) {
        var element = document.getElementById(id);
        if (element) {
            element.classList.add(className);
        }
    }

    function removeElementClass(id, className) {
        var element = document.getElementById(id);
        if (element) {
            element.classList.remove(className);
        }
    }

    function getScore(player) {
        var element = document.getElementById('score' + player);
        return element ? parseInt(element.innerText, 10) || 0 : 0;
    }

    function setScore(player, score) {
        var element = document.getElementById('score' + player);
        if (element) {
            element.innerText = String(score);
        }
    }

    function adjustScore(player, points, count, direction) {
        setScore(player, getScore(player) + (points * direction));
        if (points === 1) {
            yukoCounts[player - 1] = Math.max(0, yukoCounts[player - 1] + direction);
            updateCount(player, '_1', direction, 'YUKO');
        } else if (points === 2) {
            updateCount(player, '_2', count * direction, 'WAZA-ARI');
        } else if (points === 3) {
            updateCount(player, '_3', count * direction, 'IPPON');
        }

        updateLeadFlash();
    }

    function addScore(player, points, count) {
        adjustScore(player, points, count, 1);
    }

    function subtractScore(player, points, count) {
        adjustScore(player, points, count, -1);
    }

    function updateCount(player, suffix, delta, label) {
        var element = document.getElementById('clickCount' + player + suffix);
        if (!element) {
            return;
        }

        var valueElement = element.querySelector('.count-value');
        var current = parseInt(valueElement ? valueElement.textContent : element.innerText, 10) || 0;
        if (valueElement) {
            valueElement.textContent = String(Math.max(0, current + delta));
            return;
        }

        var separator = element.innerText.indexOf(':') === -1 ? ' ' : ' : ';
        element.innerText = Math.max(0, current + delta) + separator + label;
    }

    function getCount(player, suffix) {
        var element = document.getElementById('clickCount' + player + suffix);
        if (!element) {
            return 0;
        }

        var valueElement = element.querySelector('.count-value');
        return parseInt(valueElement ? valueElement.textContent : element.innerText, 10) || 0;
    }

    function resetCount(player, suffix, label) {
        var element = document.getElementById('clickCount' + player + suffix);
        if (!element) {
            return;
        }

        var valueElement = element.querySelector('.count-value');
        if (valueElement) {
            valueElement.textContent = '0';
            return;
        }

        var separator = element.innerText.indexOf(':') === -1 ? ' ' : ' : ';
        element.innerText = '0' + separator + label;
    }

    function compareTechnicalCounts() {
        var akaCounts = [getCount(1, '_3'), getCount(1, '_2'), yukoCounts[0]];
        var aoCounts = [getCount(2, '_3'), getCount(2, '_2'), yukoCounts[1]];

        for (var i = 0; i < akaCounts.length; i++) {
            if (akaCounts[i] > aoCounts[i]) {
                return 1;
            }
            if (aoCounts[i] > akaCounts[i]) {
                return 2;
            }
        }

        return 0;
    }

    function getTieBreakWinner() {
        if (senshu1Clicked) {
            return 1;
        }
        if (senshu2Clicked) {
            return 2;
        }

        return compareTechnicalCounts();
    }

    function updateLeadFlash() {
        var difference = getScore(1) - getScore(2);
        removeElementClass('score1', 'flashing');
        removeElementClass('score2', 'flashing');

        if (difference >= 8) {
            addElementClass('score1', 'flashing');
        } else if (difference <= -8) {
            addElementClass('score2', 'flashing');
        }
    }

    function showMatchResult() {
        var score1 = getScore(1);
        var score2 = getScore(2);
        removeElementClass('score1', 'flashing');
        removeElementClass('score2', 'flashing');

        if (score1 > score2) {
            addElementClass('score1', 'flashing');
        } else if (score2 > score1) {
            addElementClass('score2', 'flashing');
        } else {
            var tieBreakWinner = getTieBreakWinner();
            if (tieBreakWinner === 1) {
                addElementClass('score1', 'flashing');
            } else if (tieBreakWinner === 2) {
                addElementClass('score2', 'flashing');
            }
        }
    }

    function clearClasses(element) {
        if (element) {
            element.className = '';
        }
    }

    function highlightResult(winner, akaElement, aoElement) {
        clearClasses(akaElement);
        clearClasses(aoElement);

        if (winner === 0) {
            akaElement.classList.add('drawr');
            aoElement.classList.add('drawl');
        } else if (winner === 1) {
            akaElement.classList.add('akawr');
            aoElement.classList.add('akawl');
        } else if (winner === 2) {
            akaElement.classList.add('aowr');
            aoElement.classList.add('aowl');
        }
    }

    function captureMatchState() {
        var counterIds = [
            'clickCount1_1', 'clickCount1_2', 'clickCount1_3',
            'clickCount2_1', 'clickCount2_2', 'clickCount2_3'
        ];

        return {
            score1: getScore(1),
            score2: getScore(2),
            yukoCounts: yukoCounts.slice(),
            counters: counterIds.map(function (id) {
                var element = document.getElementById(id);
                return element ? { id: id, html: element.innerHTML } : null;
            }).filter(Boolean),
            TSaka: TSaka.slice(),
            TSao: TSao.slice(),
            winners: winners.slice(),
            history: Array.prototype.slice.call(document.querySelectorAll('.round-result > span')).map(function (element) {
                return { element: element, text: element.textContent, className: element.className };
            }),
            manualPenalties: manualPenalties.map(function (penalties) {
                return penalties.slice();
            }),
            senshu1Clicked: senshu1Clicked,
            senshu2Clicked: senshu2Clicked,
            h1Clicked: h1Clicked,
            h2Clicked: h2Clicked,
            h1Button: h1Button,
            h2Button: h2Button,
            penaltyButtons: Array.prototype.slice.call(document.querySelectorAll('.chui, .Senshu')).map(function (button) {
                return { element: button, className: button.className };
            }),
            scoreClasses: [1, 2].map(function (player) {
                var element = document.getElementById('score' + player);
                return element ? element.className : '';
            }),
            initialTime: initialTime,
            tenths: tenths,
            isRunning: isRunning,
            countdownColor: countdownElement ? countdownElement.style.color : ''
        };
    }

    function undoWin() {
        if (winHistory.length === 0) {
            return;
        }

        var snapshot = winHistory.pop();

        setScore(1, snapshot.score1);
        setScore(2, snapshot.score2);
        yukoCounts = snapshot.yukoCounts.slice();

        snapshot.counters.forEach(function (counter) {
            var element = document.getElementById(counter.id);
            if (element) {
                element.innerHTML = counter.html;
            }
        });

        TSaka = snapshot.TSaka.slice();
        TSao = snapshot.TSao.slice();
        winners = snapshot.winners.slice();
        snapshot.history.forEach(function (result) {
            result.element.textContent = result.text;
            result.element.className = result.className;
        });

        manualPenalties = snapshot.manualPenalties.map(function (penalties) {
            return penalties.slice();
        });
        senshu1Clicked = snapshot.senshu1Clicked;
        senshu2Clicked = snapshot.senshu2Clicked;
        h1Clicked = snapshot.h1Clicked;
        h2Clicked = snapshot.h2Clicked;
        h1Button = snapshot.h1Button;
        h2Button = snapshot.h2Button;
        snapshot.penaltyButtons.forEach(function (buttonState) {
            buttonState.element.className = buttonState.className;
        });

        [1, 2].forEach(function (player, index) {
            var element = document.getElementById('score' + player);
            if (element) {
                element.className = snapshot.scoreClasses[index];
            }
        });

        clearInterval(countdownTimer);
        countdownTimer = null;
        isRunning = false;
        initialTime = snapshot.initialTime;
        tenths = snapshot.tenths;
        updateCountdown();
        changeColor(snapshot.countdownColor);
        if (snapshot.isRunning) {
            startCountdown();
        }
        syncCountdownToggle();

        var undoButton = document.getElementById('undoMatchButton');
        if (undoButton) {
            undoButton.disabled = winHistory.length === 0;
        }
    }

    function win(player) {
        winHistory.push(captureMatchState());
        var score1 = getScore(1);
        var score2 = getScore(2);
        if (player === 0 && score1 === score2) {
            player = getTieBreakWinner();
        }

        resetCountdown();
        setScore(1, 0);
        setScore(2, 0);
        yukoCounts = [0, 0];
        resetCount(1, '_1', 'YUKO');
        resetCount(1, '_2', 'WAZA-ARI');
        resetCount(1, '_3', 'IPPON');
        resetCount(2, '_1', 'YUKO');
        resetCount(2, '_2', 'WAZA-ARI');
        resetCount(2, '_3', 'IPPON');

        TSaka.unshift(score1);
        TSao.unshift(score2);
        winners.unshift(player);
        TSaka = TSaka.slice(0, 5);
        TSao = TSao.slice(0, 5);
        winners = winners.slice(0, 5);
        for (var i = 0; i < 5; i++) {
            var akaElement = document.getElementById('TSakaD_' + (i + 1));
            var aoElement = document.getElementById('TSaoD_' + (i + 1));
            if (akaElement) {
                akaElement.innerText = String(TSaka[i]);
            }
            if (aoElement) {
                aoElement.innerText = String(TSao[i]);
            }
            highlightResult(winners[i], akaElement, aoElement);
        }

        document.querySelectorAll('.chui').forEach(function (button) {
            button.classList.remove('clicked1', 'clicked2');
        });
        document.querySelectorAll('.Senshu').forEach(function (button) {
            button.classList.remove('clicked1', 'clicked2');
        });
        manualPenalties = [
            [false, false, false, false],
            [false, false, false, false]
        ];
        senshu1Clicked = false;
        senshu2Clicked = false;
        h1Clicked = false;
        h2Clicked = false;
        h1Button = null;
        h2Button = null;

        var undoButton = document.getElementById('undoMatchButton');
        if (undoButton) {
            undoButton.disabled = false;
        }
    }

    function chui1(button) {
        togglePenalty(button, 1);
    }

    function chui2(button) {
        togglePenalty(button, 2);
    }

    function togglePenalty(button, player) {
        var ids = player === 1 ? ['C1_1', 'C2_1', 'C3_1', 'HC_1'] :
            ['C1_2', 'C2_2', 'C3_2', 'HC_2'];
        var selectedLevel = ids.indexOf(button.id);
        if (selectedLevel === -1) {
            return;
        }

        manualPenalties[player - 1][selectedLevel] = !manualPenalties[player - 1][selectedLevel];
        renderPenalties(player);
    }

    function renderPenalties(player) {
        var ids = player === 1 ? ['C1_1', 'C2_1', 'C3_1', 'HC_1'] :
            ['C1_2', 'C2_2', 'C3_2', 'HC_2'];
        var className = player === 1 ? 'clicked1' : 'clicked2';
        var manuallySelected = manualPenalties[player - 1];
        var hSelected = player === 1 ? h1Clicked : h2Clicked;

        ids.forEach(function (id, index) {
            var penalty = document.getElementById(id);
            if (penalty) {
                penalty.classList.toggle(className, manuallySelected[index] || hSelected);
            }
        });
    }

    function S1(button) {
        toggleSenshu(button, 1);
    }

    function S2(button) {
        toggleSenshu(button, 2);
    }

    function toggleSenshu(button, player) {
        var active = player === 1 ? senshu1Clicked : senshu2Clicked;
        button.classList.toggle('clicked' + player, !active);
        if (player === 1) {
            senshu1Clicked = !active;
        } else {
            senshu2Clicked = !active;
        }
    }

    async function reloadPage() {
        if (await window.confirmScoreboardReset()) {
            location.reload();
        }
    }

    function H1(button) {
        h1Clicked = !h1Clicked;
        h1Button = button;
        button.classList.toggle('clicked1', h1Clicked);
        renderPenalties(1);
        if (h1Clicked) {
            addElementClass('score2', 'flashing');
            removeElementClass('score1', 'flashing');
        } else {
            updateLeadFlash();
        }
    }

    function H2(button) {
        h2Clicked = !h2Clicked;
        h2Button = button;
        button.classList.toggle('clicked2', h2Clicked);
        renderPenalties(2);
        if (h2Clicked) {
            addElementClass('score1', 'flashing');
            removeElementClass('score2', 'flashing');
        } else {
            updateLeadFlash();
        }
    }

    function H22(button) {
        H2(button);
    }

    document.addEventListener('keydown', function (event) {
        if (event.key === 'F12') {
            event.preventDefault();
        } else if (event.key === 'F1' || event.key === '1') {
            event.preventDefault();
            startCountdown();
        } else if (event.key === 'F2' || event.key === '2') {
            event.preventDefault();
            stopCountdown();
        } else if (event.key === 'F3' || event.key === '3') {
            event.preventDefault();
            resetCountdown();
        } else if (event.key === 'F4') {
            event.preventDefault();
            updateSeconds();
        } else if (event.key === 'F5') {
            event.preventDefault();
        } else if (event.key === '=') {
            reloadPage();
        } else if (event.key === 'Escape') {
            event.preventDefault();
            kumite();
        }
    });

    document.addEventListener('contextmenu', function (event) {
        event.preventDefault();
    });

    window.kumite = kumite;
    window.changeColor = changeColor;
    window.startCountdown = startCountdown;
    window.toggleCountdown = toggleCountdown;
    window.stopCountdown = stopCountdown;
    window.resetCountdown = resetCountdown;
    window.updateSeconds = updateSeconds;
    window.addScore = addScore;
    window.subtractScore = subtractScore;
    window.win = win;
    window.undoWin = undoWin;
    window.chui1 = chui1;
    window.chui2 = chui2;
    window.S1 = S1;
    window.S2 = S2;
    window.reloadPage = reloadPage;
    window.H1 = H1;
    window.H2 = H2;
    window.H22 = H22;

    updateCountdown();
})();
