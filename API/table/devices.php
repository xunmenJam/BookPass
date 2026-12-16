<?php header('Content-Type: application/json; charset=utf-8'); ?>
[
{
  "title": "ID",
  "dataIndex": "id",
  "key": "id",
  "width": 60,
  "filterProp": "text|sort",
  "render": ["text", ["id"]]
},
{
  "title": "设备SN",
  "dataIndex": "device_sn",
  "key": "device_sn",
  "width": 150,
  "filterProp": "text",
  "render": ["text", ["device_sn"]]
},
{
  "title": "设备名称",
  "dataIndex": "device_name",
  "key": "device_name",
  "width": 150,
  "filterProp": "text",
  "render": ["text", ["device_name"]]
},
{
  "title": "设备类型",
  "dataIndex": "device_type",
  "key": "device_type",
  "width": 120,
  "filterProp": "text|radio",
  "radio": [
    { "label": "手机", "value": "PHONE", "className": "label-1" },
    { "label": "PDA", "value": "PDA", "className": "label-2" },
    { "label": "安卓PC", "value": "ANDROID_PC", "className": "label-3" },
    { "label": "平板", "value": "TABLET", "className": "label-4" }
  ],
  "render": ["tag", ["device_type"]]
},
{
  "title": "序列号",
  "dataIndex": "serial_number",
  "key": "serial_number",
  "width": 200,
  "filterProp": "text",
  "render": ["text", ["serial_number"]]
},
{
  "title": "系统版本",
  "dataIndex": "os_version",
  "key": "os_version",
  "width": 120,
  "filterProp": "text",
  "render": ["text", ["os_version"]]
},
{
  "title": "状态",
  "dataIndex": "status",
  "key": "status",
  "width": 100,
  "filterProp": "text|radio",
  "radio": [
    { "label": "未激活", "value": 0, "className": "label-1" },
    { "label": "正常", "value": 1, "className": "label-2" }
  ],
  "render": ["tag", ["status"]]
},
{
  "title": "绑定区域",
  "dataIndex": "bound_areas",
  "key": "bound_areas",
  "width": 200,
  "filterProp": "text",
  "render": ["text", ["bound_areas"]]
},
{
  "title": "创建时间",
  "dataIndex": "created_ts",
  "key": "created_ts",
  "width": 160,
  "filterProp": "text|sort",
  "render": ["date", ["created_ts"]]
},
{
  "title": "操作",
  "key": "action",
  "align": "left",
  "fixed": "end",
  "width": 160,
  "filterProp": false,
  "render": ["buttons", [{
    "icon": "edit",
    "value": "edit",
    "type": "openModal",
    "drawer": "device",
    "props": {
      "color": "primary",
      "variant": "solid"
    }
  },{
    "icon": "del",
    "value": "delete",
    "type": "confirm",
    "apiSource": "/admin/device_del",
    "dataKey": "device",
    "confirm": {
      "maskClosable": true,
      "title": "确认删除吗？",
      "content": "删除后将无法恢复",
      "okText": "删除",
      "cancelText": "取消"
    },
    "props": {
      "color": "danger",
      "variant": "filled"
    }
  },{
    "icon": "setting",
    "value": "config",
    "type": "openModal",
    "props": {
      "color": "default",
      "variant": "text"
    }
  }]]
}
]