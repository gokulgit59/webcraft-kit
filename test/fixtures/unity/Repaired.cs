using UnityEngine;
public class Repaired : MonoBehaviour {
    Rigidbody body; float[] buf = new float[64]; // "new int[2]" in a comment
    void Awake() { body = GetComponent<Rigidbody>(); }
    void Update() { Move(); }
    void Move() { body.AddForce(Vector3.up); }
}
