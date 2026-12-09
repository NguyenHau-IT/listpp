(function () {
    'use strict';

    window.askForSeconds = function () {
        return Swal.fire({
            title: 'Cài đặt thời gian',
            text: 'Nhập số giây mới:',
            input: 'number',
            inputAttributes: {
                min: '0',
                step: '1'
            },
            inputPlaceholder: 'Ví dụ: 60',
            inputValidator: function (value) {
                var seconds = Number(value);
                if (value === '' || !Number.isInteger(seconds) || seconds < 0) {
                    return 'Vui lòng nhập số giây nguyên không âm.';
                }
            },
            showCancelButton: true,
            confirmButtonText: 'Xác nhận',
            cancelButtonText: 'Hủy'
        }).then(function (result) {
            return result.isConfirmed ? Number(result.value) : null;
        });
    };

    window.confirmScoreboardReset = function () {
        return Swal.fire({
            title: 'Đặt lại bảng điểm?',
            text: 'Bạn có chắc chắn muốn đặt lại bảng điểm?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Đặt lại',
            cancelButtonText: 'Hủy',
            reverseButtons: true
        }).then(function (result) {
            return result.isConfirmed;
        });
    };
}());
