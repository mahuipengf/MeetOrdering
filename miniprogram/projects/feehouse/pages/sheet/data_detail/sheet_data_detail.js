const cloudHelper = require('../../../../../helper/cloud_helper.js');
const pageHelper = require('../../../../../helper/page_helper.js');
const ProjectBiz = require('../../../biz/project_biz.js');
const PassportBiz = require('../../../../../comm/biz/passport_biz.js');
const qr = require('../../../../../lib/tools/qrcode_lib.js');

Page({

	/**
	 * 页面的初始数据
	 */
	data: {
		isLoad: false,
		showPayQr: false, // 缴费二维码弹窗
		qrImg: '',
		tradeNo: ''
	},

	/**
	 * 生命周期函数--监听页面加载
	 */
	async onLoad(options) {
		ProjectBiz.initPage(this);
		//if (!await PassportBiz.loginMustBackWin(this)) return;

		if (!pageHelper.getOptions(this, options)) return;
		pageHelper.getOptions(this, options, 'idx');

		this._loadDetail();
	},


	_loadDetail: async function () {

		let id = this.data.id;
		if (!id) return;

		let params = {
			id
		};
		let opt = {
			title: 'bar'
		};
		let sheetData = await cloudHelper.callCloudData('sheet/my_data_detail', params, opt);
		if (!sheetData) {
			this.setData({
				isLoad: null
			})
			return;
		};

		this.setData({
			isLoad: true,
			sheetData
		});

	},

	/**
	 * 生命周期函数--监听页面初次渲染完成
	 */
	onReady() {

	},

	/**
	 * 生命周期函数--监听页面显示
	 */
	onShow() {

	},

	/**
	 * 生命周期函数--监听页面隐藏
	 */
	onHide() {

	},

	/**
	 * 生命周期函数--监听页面卸载
	 */
	onUnload() {

	},

	/**
	 * 页面相关事件处理函数--监听用户下拉动作
	 */
	async onPullDownRefresh() {
		await this._loadDetail();
		wx.stopPullDownRefresh();
	},

	/**
	 * 页面上拉触底事件的处理函数
	 */
	onReachBottom() {

	},

	/**
	 * 用户点击右上角分享
	 */
	onShareAppMessage() {

	},

	_updateResult: async function (id, idx) {
		try {
			let params = {
				id
			}
			let opts = {
				title: 'bar'
			}
			await cloudHelper.callCloudSumbit('sheet/pay_result', params, opts).then(async res => {
				this.setData({
					['sheetData.SHEET_DATA_PAY_STATUS']: res.data.status
				});
				let parent = pageHelper.getPrevPage(2);
				if (parent) {
					parent.setData({
						['dataList.list[' + idx + '].SHEET_DATA_PAY_STATUS']: res.data.status
					})
				}

			});

		}
		catch (err) {
			console.log(err);
		}
	},

	bindPayTap: async function (e) {
		let id = this.data.id;

		let params = {
			id
		}
		let opts = {
			title: '生成缴费码中'
		}
		let that = this;
		await cloudHelper.callCloudSumbit('sheet/prepay', params, opts).then(res => {
			// 本地生成缴费二维码
			let qrImg = qr.drawImg(res.data.qrContent, {
				size: 400
			});
			that.setData({
				showPayQr: true,
				qrImg,
				tradeNo: res.data.tradeNo
			});
		});
	},

	noop: function () { },

	// 关闭二维码弹窗
	bindPayCancelTap: function () {
		this.setData({
			showPayQr: false
		});
	},

	// 确认已完成缴费
	bindPayDoneTap: function () {
		let id = this.data.id;
		let idx = this.data.idx;
		let tradeNo = this.data.tradeNo;
		let that = this;

		wx.showModal({
			title: '温馨提示',
			content: '请确认已通过扫码完成缴费',
			success(res) {
				if (!res.confirm) return;

				let opts = {
					title: '缴费确认中'
				};
				cloudHelper.callCloudSumbit('sheet/pay_done', { id, tradeNo }, opts).then(res => {
					that.setData({
						showPayQr: false
					});
					wx.showToast({
						title: '缴费成功',
						icon: 'success'
					});

					// 刷新当前详情页
					that._loadDetail();

					// 刷新列表页对应条目状态
					let parent = pageHelper.getPrevPage(2);
					if (parent) {
						parent.setData({
							['dataList.list[' + idx + '].SHEET_DATA_PAY_STATUS']: 1
						})
					}
				});
			}
		});
	},

})