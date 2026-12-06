import { useState } from "react";
import { Image, Text } from "react-native";
import * as ImagePicker from "expo-image-picker";
import Toast from "react-native-toast-message";
import { api, extractError } from "../../api/client";
import { Card, Field, PrimaryButton, SecondaryButton, Screen } from "../../components/UI";
import { colors, fontSize, radius, rs } from "../../constants/theme";
import { emitAppRefresh } from "../../utils/refreshEvents";

export default function CreateDisputeScreen({ route, navigation }) {
  const [reason, setReason] = useState("");
  const [comment, setComment] = useState("");
  const [proof, setProof] = useState(null);
  const [saving, setSaving] = useState(false);
  const { transactionId } = route.params;

  const pickProof = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8
    });
    if (!result.canceled) {
      setProof(result.assets[0]);
    }
  };

  const submit = async () => {
    try {
      setSaving(true);
      const payload = new FormData();
      payload.append("reason", reason);
      payload.append("comment", comment);
      if (proof) {
        payload.append("proofImage", {
          uri: proof.uri,
          name: proof.fileName || "proof.jpg",
          type: proof.mimeType || "image/jpeg"
        });
      }
      await api.post(`/disputes/create/${transactionId}`, payload, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      emitAppRefresh("dispute_created");
      Toast.show({ type: "success", text1: "Dispute created" });
      navigation.replace("Disputes");
    } catch (error) {
      Toast.show({ type: "error", text1: extractError(error) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen title="Create Dispute" subtitle="Report a coupon issue against a purchased transaction.">
      <Card>
        <Field label="Reason" value={reason} onChangeText={setReason} placeholder="Coupon did not work" />
        <Field label="Comment" value={comment} onChangeText={setComment} placeholder="Describe the issue" multiline />
        <SecondaryButton label={proof ? "Change Proof Image" : "Upload Proof Image"} onPress={pickProof} />
        {proof ? (
          <>
            <Image source={{ uri: proof.uri }} style={{ width: "100%", height: rs(180), borderRadius: radius.lg }} />
            <Text style={{ color: colors.muted, fontSize: fontSize.sm }}>{proof.fileName || "Selected proof image"}</Text>
          </>
        ) : null}
        <PrimaryButton label={saving ? "Submitting" : "Submit Dispute"} onPress={submit} loading={saving} />
      </Card>
    </Screen>
  );
}
