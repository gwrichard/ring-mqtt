import BaseStation from './base-station.js'

// Map Ring interface names to a non-identifying connection type for HA.
const NETWORK_TYPES = {
    eth0: 'ethernet',
    wlan0: 'wifi',
    ppp0: 'cellular'
}

export default class BaseStationPro extends BaseStation {
    constructor(deviceInfo) {
        super(deviceInfo)
        // Model only. Do not change deviceData.name; HA entity ids depend on
        // '{location} Base Station' staying identical to the classic base station.
        this.deviceData.mdl = 'Alarm Pro Base Station'
        this.addProDiagnosticEntities()
    }

    addProDiagnosticEntities() {
        const data = this.device.data || {}

        if (Object.prototype.hasOwnProperty.call(data, 'batteryBackup')) {
            this.entity.battery_backup = {
                component: 'sensor',
                category: 'diagnostic',
                name: 'Battery backup',
                icon: 'mdi:battery-charging',
                parent_state_topic: 'info/state',
                value_template: '{{ value_json["batteryBackup"] | default("") }}'
            }
        }

        if (Object.prototype.hasOwnProperty.call(data, 'acStatus') ||
            Object.prototype.hasOwnProperty.call(data, 'powerSource')) {
            this.entity.ac_power = {
                component: 'sensor',
                category: 'diagnostic',
                name: 'AC power',
                icon: 'mdi:power-plug',
                parent_state_topic: 'info/state',
                attributes: 'ac',
                value_template: '{{ value_json["acPower"] | default("") }}'
            }
        }

        if (Object.prototype.hasOwnProperty.call(data, 'networkConnection')) {
            this.entity.network_connection = {
                component: 'sensor',
                category: 'diagnostic',
                name: 'Network connection',
                icon: 'mdi:lan',
                parent_state_topic: 'info/state',
                attributes: 'network',
                value_template: '{{ value_json["networkType"] | default("") }}'
            }
        }

        if (Object.prototype.hasOwnProperty.call(data, 'hasLteBackupSubscription')) {
            this.entity.lte_backup = {
                component: 'sensor',
                category: 'diagnostic',
                name: 'LTE backup',
                icon: 'mdi:signal',
                parent_state_topic: 'info/state',
                attributes: 'lte',
                value_template: '{{ value_json["lteBackup"] | default("") }}'
            }
        }
    }

    // Additive info JSON fields. No IPs, APNs, SSIDs, or serials.
    extraInfoAttributes() {
        const data = this.device.data || {}
        const out = {}

        if (Object.prototype.hasOwnProperty.call(data, 'batteryBackup')) {
            out.batteryBackup = data.batteryBackup
        }

        const hasAc = Object.prototype.hasOwnProperty.call(data, 'acStatus')
        const hasPower = Object.prototype.hasOwnProperty.call(data, 'powerSource')
        if (hasAc || hasPower) {
            out.acPower = hasAc ? data.acStatus : data.powerSource
            if (hasAc) out.acStatus = data.acStatus
            if (hasPower) out.powerSource = data.powerSource
        }

        if (Object.prototype.hasOwnProperty.call(data, 'networkConnection')) {
            const iface = data.networkConnection
            out.networkInterface = iface
            out.networkType = NETWORK_TYPES[iface] || iface || ''
            const net = data.networks && data.networks[iface]
            if (net && typeof net === 'object') {
                if (typeof net.interfaceStatus === 'string') out.networkStatus = net.interfaceStatus
                if (typeof net.type === 'string') out.networkMedia = net.type
                if (typeof net.signalQuality === 'string') out.networkSignalQuality = net.signalQuality
                if (typeof net.rssi === 'number') out.networkSignalDbm = net.rssi
            }
        }

        if (Object.prototype.hasOwnProperty.call(data, 'hasLteBackupSubscription')) {
            const subscribed = Boolean(data.hasLteBackupSubscription)
            const onCell = data.networkConnection === 'ppp0'
            out.lteBackup = !subscribed ? 'not_subscribed' : (onCell ? 'active' : 'standby')
            out.lteBackupSubscribed = subscribed
            if (Object.prototype.hasOwnProperty.call(data, 'ltePreferred')) {
                out.ltePreferred = Boolean(data.ltePreferred)
            }
            if (Object.prototype.hasOwnProperty.call(data, 'lteDataExhausted')) {
                out.lteDataExhausted = Boolean(data.lteDataExhausted)
            }
            if (data.cellModemIssue && data.cellModemIssue !== 'none') {
                out.lteModemIssue = data.cellModemIssue
            }
            const cell = data.networks && data.networks.ppp0
            if (cell && typeof cell === 'object') {
                if (typeof cell.interfaceStatus === 'string') out.lteInterfaceStatus = cell.interfaceStatus
                if (typeof cell.signalQuality === 'string') out.lteSignalQuality = cell.signalQuality
            }
        }

        return out
    }
}
